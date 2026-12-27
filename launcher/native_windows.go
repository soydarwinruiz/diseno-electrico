package main

import (
 "errors"
 "fmt"
 "os"
 "os/exec"
 "path/filepath"
 "runtime"
 "syscall"
 "unsafe"

 webview2 "github.com/jchv/go-webview2"
)

func nativeURL(file, updated string, automatic bool, fragment string) string {
 return programURL(file, updated, automatic)+"&native=1"+fragment
}

func launch(file, base, updated string, automatic bool, fragment string) error {
 return runNative(file, filepath.Join(base,"DisenoElectrico","WebView2"), nativeURL(file,updated,automatic,fragment),nil)
}

func runNative(file, profile, address string, ready func(webview2.WebView)) error {
 runtime.LockOSThread()
 defer runtime.UnlockOSThread()
 if err:=os.MkdirAll(profile,0700); err!=nil{return err}
 // El perfil es independiente de Edge/Chrome y no se elimina al actualizar.
 w:=webview2.NewWithOptions(webview2.WebViewOptions{DataPath:profile,AutoFocus:true,WindowOptions:webview2.WindowOptions{Title:"Diseño Eléctrico",Width:1440,Height:900,Center:true}})
 if w==nil{return errors.New("No se pudo iniciar WebView2. Instale Microsoft Edge WebView2 Runtime (Evergreen) desde Microsoft y vuelva a abrir Diseño Eléctrico.")}
 defer w.Destroy()
 if ready!=nil {ready(w)}
 w.Navigate(address)
 w.Run()
 return nil
}

func showLaunchError(err error) {
 title,_:=syscall.UTF16PtrFromString("Diseño Eléctrico")
 body,_:=syscall.UTF16PtrFromString(err.Error()+"\n\nRuntime: https://developer.microsoft.com/microsoft-edge/webview2/")
 syscall.NewLazyDLL("user32.dll").NewProc("MessageBoxW").Call(0,uintptr(unsafe.Pointer(body)),uintptr(unsafe.Pointer(title)),0x10)
}

// Abrir el perfil anterior únicamente a petición del usuario para respaldarlo.
func launchLegacy(file, browser string) error {
 var rel string
 switch browser {
 case "edge":rel=`Microsoft\Edge\Application\msedge.exe`
 case "chrome":rel=`Google\Chrome\Application\chrome.exe`
 default:return errors.New("navegador no permitido")
 }
 for _,base:=range []string{os.Getenv("ProgramFiles(x86)"),os.Getenv("ProgramFiles"),os.Getenv("LOCALAPPDATA")} {
  if base==""{continue}
  p:=filepath.Join(base,rel)
  if st,err:=os.Stat(p);err==nil&&!st.IsDir(){
   return exec.Command(p,"--app="+programURL(file,"",false)+"&migracion=1","--window-size=1200,800").Start()
  }
 }
 return fmt.Errorf("no se encontró %s",browser)
}
