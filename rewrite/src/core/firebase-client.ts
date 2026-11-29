import{getApps,initializeApp,type FirebaseOptions}from"firebase/app";
import{getAuth}from"firebase/auth";
import{FirebaseAuthPort}from"./firebase-auth";
const env=import.meta.env;
export function createFirebaseAuthPort():FirebaseAuthPort|null{
 const config:FirebaseOptions={apiKey:env.VITE_FIREBASE_API_KEY,authDomain:env.VITE_FIREBASE_AUTH_DOMAIN,databaseURL:env.VITE_FIREBASE_DATABASE_URL,projectId:env.VITE_FIREBASE_PROJECT_ID,appId:env.VITE_FIREBASE_APP_ID};
 const required=[config.apiKey,config.authDomain,config.projectId,config.appId];
 if(required.some(value=>typeof value!=="string"||!value.trim()))return null;
 const app=getApps().find(candidate=>candidate.name==="topkey-activity-hub")??initializeApp(config,"topkey-activity-hub");
 return new FirebaseAuthPort(getAuth(app));
}