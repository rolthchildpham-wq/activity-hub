export interface ActivityHubRuntimeEnv {
  VITE_ACTIVITY_HUB_ENV?: string;
  VITE_ACTIVITY_EVENTS_ROOT?: string;
  VITE_FIREBASE_DATABASE_URL?: string;
  VITE_FIREBASE_PROJECT_ID?: string;
  VITE_ACTIVITY_HUB_STAGING_PROJECT_ID?: string;
}

export interface StagingEventStoreConfig {
  environment: "staging";
  root: "activity_hub_staging";
  databaseURL: string;
  projectId: string;
}

/**
 * Fail-closed gate for client-side event persistence.
 *
 * A generic Firebase configuration is not enough to enable writes. The caller
 * must explicitly declare staging, use the isolated staging root, and pin the
 * Firebase project ID to a separately declared staging project ID.
 */
export function resolveStagingEventStoreConfig(
  env: ActivityHubRuntimeEnv
): StagingEventStoreConfig | null {
  const projectId = env.VITE_FIREBASE_PROJECT_ID?.trim();
  const expectedProjectId = env.VITE_ACTIVITY_HUB_STAGING_PROJECT_ID?.trim();
  const databaseURL = env.VITE_FIREBASE_DATABASE_URL?.trim();

  if (env.VITE_ACTIVITY_HUB_ENV !== "staging") return null;
  if (env.VITE_ACTIVITY_EVENTS_ROOT !== "activity_hub_staging") return null;
  if (!projectId || !expectedProjectId || projectId !== expectedProjectId) return null;
  if (!databaseURL) return null;

  try {
    const url = new URL(databaseURL);
    if (url.protocol !== "https:" || url.username || url.password) return null;
  } catch {
    return null;
  }

  return {
    environment: "staging",
    root: "activity_hub_staging",
    databaseURL,
    projectId
  };
}
