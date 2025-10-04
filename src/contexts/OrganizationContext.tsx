import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { supabase } from '../lib/supabase';
import { Organization, Workspace } from '../types/database';
import { useAuth } from './AuthContext';

interface OrganizationContextType {
  organizations: Organization[];
  currentOrganization: Organization | null;
  workspaces: Workspace[];
  currentWorkspace: Workspace | null;
  loading: boolean;
  setCurrentOrganization: (org: Organization | null) => void;
  setCurrentWorkspace: (workspace: Workspace | null) => void;
  createOrganization: (name: string, slug: string) => Promise<Organization | null>;
  createWorkspace: (organizationId: string, name: string, description?: string) => Promise<Workspace | null>;
  refreshOrganizations: () => Promise<void>;
  refreshWorkspaces: () => Promise<void>;
}

const OrganizationContext = createContext<OrganizationContextType | undefined>(undefined);

export function OrganizationProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [currentOrganization, setCurrentOrganization] = useState<Organization | null>(null);
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [currentWorkspace, setCurrentWorkspace] = useState<Workspace | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchOrganizations = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('organizations')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setOrganizations(data || []);

      if (data && data.length > 0 && !currentOrganization) {
        setCurrentOrganization(data[0]);
      }
    } catch (error) {
      console.error('Error fetching organizations:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchWorkspaces = async () => {
    if (!user || !currentOrganization) return;

    try {
      const { data, error } = await supabase
        .from('workspaces')
        .select('*')
        .eq('organization_id', currentOrganization.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setWorkspaces(data || []);
    } catch (error) {
      console.error('Error fetching workspaces:', error);
    }
  };

  useEffect(() => {
    if (user) {
      fetchOrganizations();
    } else {
      setOrganizations([]);
      setCurrentOrganization(null);
      setWorkspaces([]);
      setCurrentWorkspace(null);
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (currentOrganization) {
      fetchWorkspaces();
    } else {
      setWorkspaces([]);
      setCurrentWorkspace(null);
    }
  }, [currentOrganization]);

  const createOrganization = async (name: string, slug: string): Promise<Organization | null> => {
    if (!user) return null;

    try {
      const { data, error } = await supabase
        .from('organizations')
        .insert({
          name,
          slug,
          created_by: user.id,
        })
        .select()
        .single();

      if (error) throw error;

      await fetchOrganizations();
      return data;
    } catch (error) {
      console.error('Error creating organization:', error);
      return null;
    }
  };

  const createWorkspace = async (
    organizationId: string,
    name: string,
    description?: string
  ): Promise<Workspace | null> => {
    if (!user) return null;

    try {
      const { data, error } = await supabase
        .from('workspaces')
        .insert({
          organization_id: organizationId,
          name,
          description: description || '',
          created_by: user.id,
        })
        .select()
        .single();

      if (error) throw error;

      await fetchWorkspaces();
      return data;
    } catch (error) {
      console.error('Error creating workspace:', error);
      return null;
    }
  };

  const value = {
    organizations,
    currentOrganization,
    workspaces,
    currentWorkspace,
    loading,
    setCurrentOrganization,
    setCurrentWorkspace,
    createOrganization,
    createWorkspace,
    refreshOrganizations: fetchOrganizations,
    refreshWorkspaces: fetchWorkspaces,
  };

  return <OrganizationContext.Provider value={value}>{children}</OrganizationContext.Provider>;
}

export function useOrganization() {
  const context = useContext(OrganizationContext);
  if (context === undefined) {
    throw new Error('useOrganization must be used within an OrganizationProvider');
  }
  return context;
}
