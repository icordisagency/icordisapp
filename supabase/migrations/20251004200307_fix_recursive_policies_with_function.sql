/*
  # Fix récursion RLS avec fonction sécurisée

  ## Problème
  - SELECT organizations vérifie organization_members
  - SELECT organization_members vérifie organization_members (récursion!)
  
  ## Solution
  - Créer une fonction helper avec SECURITY DEFINER pour vérifier l'appartenance
  - Utiliser cette fonction dans les politiques pour éviter la récursion
  - La fonction bypass RLS donc pas de récursion

  ## Modifications
  - Fonction helper is_organization_member()
  - Nouvelles politiques utilisant cette fonction
*/

-- Supprimer les anciennes politiques
DROP POLICY IF EXISTS "Les utilisateurs peuvent voir leurs organisations" ON organizations;
DROP POLICY IF EXISTS "Les utilisateurs authentifiés peuvent créer des organisations" ON organizations;
DROP POLICY IF EXISTS "Les admins peuvent modifier leurs organisations" ON organizations;
DROP POLICY IF EXISTS "Les membres peuvent voir les autres membres" ON organization_members;
DROP POLICY IF EXISTS "Insertion de membres autorisée" ON organization_members;
DROP POLICY IF EXISTS "Les admins peuvent modifier les rôles" ON organization_members;
DROP POLICY IF EXISTS "Les admins et utilisateurs peuvent supprimer des membres" ON organization_members;

-- Créer une fonction helper qui bypass RLS
CREATE OR REPLACE FUNCTION is_organization_member(org_id uuid, user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM organization_members
    WHERE organization_id = org_id
    AND organization_members.user_id = user_id
  );
END;
$$;

-- Créer une fonction helper pour vérifier si admin
CREATE OR REPLACE FUNCTION is_organization_admin(org_id uuid, user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM organization_members
    WHERE organization_id = org_id
    AND organization_members.user_id = user_id
    AND role IN ('owner', 'admin')
  );
END;
$$;

-- NOUVELLES POLITIQUES SANS RÉCURSION

-- Organizations: SELECT (utilise fonction helper)
CREATE POLICY "Les utilisateurs peuvent voir leurs organisations"
  ON organizations FOR SELECT
  TO authenticated
  USING (is_organization_member(id, auth.uid()));

-- Organizations: INSERT
CREATE POLICY "Les utilisateurs authentifiés peuvent créer des organisations"
  ON organizations FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = created_by);

-- Organizations: UPDATE (utilise fonction helper)
CREATE POLICY "Les admins peuvent modifier leurs organisations"
  ON organizations FOR UPDATE
  TO authenticated
  USING (is_organization_admin(id, auth.uid()));

-- Organization_members: SELECT (simple, pas de subquery)
CREATE POLICY "Les membres peuvent voir les autres membres"
  ON organization_members FOR SELECT
  TO authenticated
  USING (
    -- Peut voir ses propres memberships
    user_id = auth.uid()
    OR
    -- Ou si membre de la même org (via fonction)
    is_organization_member(organization_id, auth.uid())
  );

-- Organization_members: INSERT (permissif pour le trigger)
CREATE POLICY "Insertion de membres autorisée"
  ON organization_members FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Organization_members: UPDATE (utilise fonction helper)
CREATE POLICY "Les admins peuvent modifier les rôles"
  ON organization_members FOR UPDATE
  TO authenticated
  USING (
    is_organization_admin(organization_id, auth.uid())
    AND id != (
      SELECT id FROM organization_members 
      WHERE organization_id = organization_members.organization_id 
      AND user_id = auth.uid() 
      LIMIT 1
    )
  );

-- Organization_members: DELETE
CREATE POLICY "Les admins et utilisateurs peuvent supprimer des membres"
  ON organization_members FOR DELETE
  TO authenticated
  USING (
    user_id = auth.uid()
    OR
    is_organization_admin(organization_id, auth.uid())
  );
