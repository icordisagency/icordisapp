/*
  # Fix final des politiques RLS sans ambiguïté

  ## Problème
  - Paramètres de fonction avec le même nom que les colonnes (user_id)
  - Cause une ambiguïté dans PostgreSQL

  ## Solution
  - Renommer les paramètres en check_user_id
  - Recréer toutes les politiques proprement

  ## Modifications
  - Fonctions helper avec paramètres renommés
  - Toutes les politiques RLS recréées
*/

-- Créer les fonctions helper avec paramètres NON ambigus
CREATE OR REPLACE FUNCTION is_organization_member(org_id uuid, check_user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM organization_members
    WHERE organization_id = org_id
    AND user_id = check_user_id
  );
END;
$$;

CREATE OR REPLACE FUNCTION is_organization_admin(org_id uuid, check_user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM organization_members
    WHERE organization_id = org_id
    AND user_id = check_user_id
    AND role IN ('owner', 'admin')
  );
END;
$$;

-- Organizations: SELECT
CREATE POLICY "Les utilisateurs peuvent voir leurs organisations"
  ON organizations FOR SELECT
  TO authenticated
  USING (is_organization_member(id, auth.uid()));

-- Organizations: INSERT
CREATE POLICY "Les utilisateurs authentifiés peuvent créer des organisations"
  ON organizations FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = created_by);

-- Organizations: UPDATE
CREATE POLICY "Les admins peuvent modifier leurs organisations"
  ON organizations FOR UPDATE
  TO authenticated
  USING (is_organization_admin(id, auth.uid()));

-- Organization_members: SELECT
CREATE POLICY "Les membres peuvent voir les autres membres"
  ON organization_members FOR SELECT
  TO authenticated
  USING (
    organization_members.user_id = auth.uid()
    OR
    is_organization_member(organization_members.organization_id, auth.uid())
  );

-- Organization_members: INSERT
CREATE POLICY "Insertion de membres autorisée"
  ON organization_members FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Organization_members: UPDATE
CREATE POLICY "Les admins peuvent modifier les rôles"
  ON organization_members FOR UPDATE
  TO authenticated
  USING (
    is_organization_admin(organization_members.organization_id, auth.uid())
    AND organization_members.user_id != auth.uid()
  );

-- Organization_members: DELETE
CREATE POLICY "Les admins et utilisateurs peuvent supprimer des membres"
  ON organization_members FOR DELETE
  TO authenticated
  USING (
    organization_members.user_id = auth.uid()
    OR
    is_organization_admin(organization_members.organization_id, auth.uid())
  );
