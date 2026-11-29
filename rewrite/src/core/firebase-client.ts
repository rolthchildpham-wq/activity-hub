import{getApps,initializeApp,type FirebaseApp,type FirebaseOptions}from"firebase/app";
import{getAuth}from"firebase/auth";
import{getDatabase}from"firebase/database";
import{FirebaseAuthPort}from"./firebase-auth";
import{FirebaseEventRepository}from"./firebase-event-repository";
const env=import.meta.env;
export function getConfiguredFirebaseApp():FirebaseApp|null{
 const config:FirebaseOptions={apiKey:env.VITE_FIREBASE_API_KEY,authDomain:env.VITE_FIREBASE_AUTH_DOMAIN,databaseURL:env.VITE_FIREBASE_DATABASE_URL,projectId:env.VITE_FIREBASE_PROJECT_ID,appId:env.VITE_FIREBASE_APP_ID};
 const required=[config.apiKey,config.authDomain,config.projectId,config.appId];
 if(required.some(value=>typeof value!=="string"||!value.trim()))return null;
 return getApps().find(candidate=>candidate.name==="topkey-activity-hub")??initializeApp(config,"topkey-activity-hub");
}
export function createFirebaseAuthPort():FirebaseAuthPort|null{
 const app=getConfiguredFirebaseApp();return app?new FirebaseAuthPort(getAuth(app)):null;
}
/** Returns null unless both the Firebase app and an explicit non-production root are configured. */
export function createFirebaseEventRepository(scope:string):FirebaseEventRepository|null{
 const app=getConfiguredFirebaseApp(),root=env.VITE_ACTIVITY_EVENTS_ROOT,databaseURL=env.VITE_FIREBASE_DATABASE_URL;
 if(!app||!databaseURL||!root?.trim()||!scope.trim())return null;
 const paths={collection:(tenant:string)=>`${root}/${tenant}/events`,item:(tenant:string,id:string)=>`${root}/${tenant}/events/${id}`};
 return new FirebaseEventRepository(getDatabase(app),paths,scope);
}
