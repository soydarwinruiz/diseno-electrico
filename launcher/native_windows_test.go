package main

import (
 "os"
 "testing"
 "time"
 webview2 "github.com/jchv/go-webview2"
)

func TestNativeWebView2(t *testing.T){
 if os.Getenv("DE_NATIVE_TEST")!="1"{t.Skip("prueba de ventana Windows")}
 dir:=t.TempDir()
 if err:=setAuto(dir,false);err!=nil{t.Fatal(err)}
 file,active,_,err:=prepare(dir);if err!=nil{t.Fatal(err)}
 fragment,closeSession,err:=openDesktopSession(dir,active);if err!=nil{t.Fatal(err)}
 defer closeSession()
 // WebView2 conserva procesos de perfil unos segundos después de cerrar.
 // Usar un perfil temporal del runner separado del TempDir que Go borra inmediatamente.
 profile,err:=os.MkdirTemp(os.Getenv("RUNNER_TEMP"),"de-webview2-smoke-");if err!=nil{t.Fatal(err)}
 defer func(){_ = os.RemoveAll(profile)}()
 result:=make(chan string,1)
 var timer *time.Timer
 err=runNative(file,profile,nativeURL(file,"",false,fragment),func(w webview2.WebView){
  if e:=w.Bind("deSmokeResult",func(message string){
   select{case result<-message:default:}
   w.Destroy()
  });e!=nil{t.Error(e)}
  w.Init(`addEventListener('load',()=>setTimeout(async()=>{try{
    if(!document.querySelector('#desktopWorkspace')||!document.querySelector('#cv')||!DESKTOP||!state.devices.length)throw Error('editor no iniciado');
    const status=await launcherRequest('status');if(!status.phase)throw Error('puente no disponible');
    await launcherRequest('library-save',await backupData());
    const backup=await launcherRequest('library-load');
    if(backup.app!=='DisenoElectrico-respaldo')throw Error('copia no disponible');
    window.deSmokeResult('ok');
  }catch(e){window.deSmokeResult(String(e))}},1500));`)
  timer=time.AfterFunc(45*time.Second,func(){select{case result<-"timeout WebView2":w.Dispatch(func(){w.Destroy()});default:}})
 })
 if timer!=nil{timer.Stop()}
 if err!=nil{t.Fatal(err)}
 select{case r:=<-result:if r!="ok"{t.Fatal(r)};default:t.Fatal("ventana cerrada antes de completar la prueba")}
}
