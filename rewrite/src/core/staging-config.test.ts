import { describe, expect, it } from "vitest";
import { resolveStagingEventStoreConfig } from "./staging-config";

const validEnv = {
  VITE_ACTIVITY_HUB_ENV: "staging",
  VITE_ACTIVITY_EVENTS_ROOT: "activity_hub_staging",
  VITE_FIREBASE_DATABASE_URL: "https://activity-hub-staging-default-rtdb.asia-southeast1.firebasedatabase.app",
  VITE_FIREBASE_PROJECT_ID: "activity-hub-staging",
  VITE_ACTIVITY_HUB_STAGING_PROJECT_ID: "activity-hub-staging"
};

describe("staging event-store configuration gate", () => {
  it("accepts only an explicitly pinned staging project and isolated root", () => {
    expect(resolveStagingEventStoreConfig(validEnv)).toEqual({
      environment: "staging",
      root: "activity_hub_staging",
      databaseURL: validEnv.VITE_FIREBASE_DATABASE_URL,
      projectId: "activity-hub-staging"
    });
  });

  it("fails closed when the environment is missing or production", () => {
    expect(resolveStagingEventStoreConfig({ ...validEnv, VITE_ACTIVITY_HUB_ENV: undefined })).toBeNull();
    expect(resolveStagingEventStoreConfig({ ...validEnv, VITE_ACTIVITY_HUB_ENV: "production" })).toBeNull();
  });

  it("rejects every root except the isolated staging root", () => {
    expect(resolveStagingEventStoreConfig({ ...validEnv, VITE_ACTIVITY_EVENTS_ROOT: "topkey_badminton_vnext_2026" })).toBeNull();
    expect(resolveStagingEventStoreConfig({ ...validEnv, VITE_ACTIVITY_EVENTS_ROOT: "activity_hub" })).toBeNull();
  });

  it("requires a separate staging project ID pin to match the Firebase project", () => {
    expect(resolveStagingEventStoreConfig({ ...validEnv, VITE_ACTIVITY_HUB_STAGING_PROJECT_ID: undefined })).toBeNull();
    expect(resolveStagingEventStoreConfig({ ...validEnv, VITE_ACTIVITY_HUB_STAGING_PROJECT_ID: "topkey-production" })).toBeNull();
  });

  it("rejects missing, malformed, insecure, or credential-bearing database URLs", () => {
    expect(resolveStagingEventStoreConfig({ ...validEnv, VITE_FIREBASE_DATABASE_URL: "" })).toBeNull();
    expect(resolveStagingEventStoreConfig({ ...validEnv, VITE_FIREBASE_DATABASE_URL: "not-a-url" })).toBeNull();
    expect(resolveStagingEventStoreConfig({ ...validEnv, VITE_FIREBASE_DATABASE_URL: "http://localhost:9000" })).toBeNull();
    expect(resolveStagingEventStoreConfig({ ...validEnv, VITE_FIREBASE_DATABASE_URL: "https://user:pass@example.com" })).toBeNull();
  });
});
