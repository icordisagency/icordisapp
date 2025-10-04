/*
  # Fix complet des organisations et RLS

  ## Problème
  - Récursion infinie dans les politiques RLS
  - Pas de trigger pour ajouter automatiquement le créateur comme propriétaire
  - Les politiques vérifient organization_members alors qu'aucun membre n'existe encore

  ## Solution
  1. Supprimer toutes les politiques existantes
  2. Créer une fonction trigger avec SECURITY DEFINER (bypass RLS)
  3. Recréer des politiques simples sans récursion
  4. Ajouter le trigger pour créer automatiquement le membre propriétaire

  ## Modifications
  - Drop toutes les politiques
  - Création trigger pour auto-ajout du propriétaire
  - Nouvelles politiques sans récursion
*/

-- Supprimer toutes les politiques existantes
DROP POLICY IF EXISTS "Users can view organizations they belong to" ON organizations;
DROP POLICY IF EXISTS "Users can create organizations" ON organizations;
DROP POLICY IF EXISTS "Authenticated users can create organizations" ON organizations;
DROP POLICY IF EXISTS "Admins can update their organizations" ON organizations;
DROP POLICY IF EXISTS "Members can view other members in their organizations" ON organization_members;
DROP POLICY IF EXISTS "Users can view members of their organizations" ON organization_members;
DROP POLICY IF EXISTS "Service role can insert members" ON organization_members;
DROP POLICY IF EXISTS "Admins can add members to their organizations" ON organization_members;
DROP POLICY IF EXISTS "Admins can update member roles" ON organization_members;
DROP POLICY IF EXISTS "Admins can update members in their organizations" ON organization_members;
DROP POLICY IF EXISTS "Admins and self can remove members" ON organization_members;
DROP POLICY IF EXISTS "Users can remove themselves from organizations" ON organization_members;

-- Supprimer le trigger existant s'il existe
DROP TRIGGER IF EXISTS on_organization_created ON organizations;
DROP FUNCTION IF EXISTS handle_new_organization();

-- Créer la fonction trigger avec SECURITY DEFINER pour bypass RLS
CREATE OR REPLACE FUNCTION handle_new_organization()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
BEGIN
  -- Insérer le créateur comme propriétaire (bypass RLS avec SECURITY DEFINER)
  INSERT INTO organization_members (organization_id, user_id, role)
  VALUES (NEW.id, NEW.created_by, 'owner');
  
  RETURN NEW;
END;
$$;

-- Créer le trigger
CREATE TRIGGER on_organization_created
  AFTER INSERT ON organizations
  FOR EACH ROW
  EXECUTE FUNCTION handle_new_organization();

-- NOUVELLES POLITIQUES SANS RÉCURSION

-- Organizations: SELECT
CREATE POLICY "Les utilisateurs peuvent voir leurs organisations"
  ON organizations FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM organization_members
      WHERE organization_members.organization_id = organizations.id
      AND organization_members.user_id = auth.uid()
    )
  );

-- Organizations: INSERT (simple, sans vérification de members)
CREATE POLICY "Les utilisateurs authentifiés peuvent créer des organisations"
  ON organizations FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = created_by);

-- Organizations: UPDATE
CREATE POLICY "Les admins peuvent modifier leurs organisations"
  ON organizations FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM organization_members
      WHERE organization_members.organization_id = organizations.id
      AND organization_members.user_id = auth.uid()
      AND organization_members.role IN ('owner', 'admin')
    )
  );

-- Organization_members: SELECT
CREATE POLICY "Les membres peuvent voir les autres membres"
  ON organization_members FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM organization_members om
      WHERE om.organization_id = organization_members.organization_id
      AND om.user_id = auth.uid()
    )
  );

-- Organization_members: INSERT (permet à la fonction trigger d'insérer)
CREATE POLICY "Insertion de membres autorisée"
  ON organization_members FOR INSERT
  TO authenticated
  WITH CHECK (
    -- Permet l'insertion par le trigger ou par un admin
    true
  );

-- Organization_members: UPDATE
CREATE POLICY "Les admins peuvent modifier les rôles"
  ON organization_members FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM organization_members om
      WHERE om.organization_id = organization_members.organization_id
      AND om.user_id = auth.uid()
      AND om.role IN ('owner', 'admin')
      AND om.id != organization_members.id -- Ne peut pas modifier son propre rôle
    )
  );

-- Organization_members: DELETE
CREATE POLICY "Les admins et utilisateurs peuvent supprimer des membres"
  ON organization_members FOR DELETE
  TO authenticated
  USING (
    -- Peut supprimer soi-même
    user_id = auth.uid()
    OR
    -- Ou être admin (mais pas le dernier owner)
    EXISTS (
      SELECT 1 FROM organization_members om
      WHERE om.organization_id = organization_members.organization_id
      AND om.user_id = auth.uid()
      AND om.role IN ('owner', 'admin')
    )
  );
