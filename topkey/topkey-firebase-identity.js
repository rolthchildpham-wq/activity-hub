/* TOPKEY Firebase identity: one email/password sign-in implementation shared by VLog and every sport. */
(()=>{'use strict';
 if(window.TopkeyFirebaseIdentity)return;
 async function signIn(auth,email,password){
  if(!auth||typeof auth.signInWithEmailAndPassword!=='function')throw new Error('Firebase Authentication chưa sẵn sàng.');
  const normalizedEmail=String(email||'').trim(),secret=String(password||'');
  if(!normalizedEmail||!secret)throw new Error('Nhập đầy đủ email và mật khẩu.');
  const persistence=window.firebase?.auth?.Auth?.Persistence?.LOCAL;
  if(persistence&&typeof auth.setPersistence==='function'){
   try{await auth.setPersistence(persistence)}
   catch(error){console.warn('Firebase persistence fallback',error)}
  }
  return auth.signInWithEmailAndPassword(normalizedEmail,secret);
 }
 window.TopkeyFirebaseIdentity=Object.freeze({signIn,contract:'TOPKEY_FIREBASE_IDENTITY_001'});
})();
