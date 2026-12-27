package main

import (
 "encoding/json"
 "io"
 "net/http"
 "os"
 "path/filepath"
)

const maxLibrary = 128 << 20

// Rutas fijas exclusivamente; nunca se aceptan nombres de archivo del editor.
func (s *updateSession) serveLibrary(w http.ResponseWriter,r *http.Request) bool {
 switch r.URL.Path {
 case "/library-load","/library-save","/migrate-edge","/migrate-chrome":
 default:return false
 }
 s.libraryMu.Lock()
 defer s.libraryMu.Unlock()
 w.Header().Set("Content-Type","application/json")
 dir:=filepath.Join(s.dir,"Biblioteca")
 path:=filepath.Join(dir,"respaldo.json")
 switch r.URL.Path {
 case "/library-load":
  data,err:=os.ReadFile(path)
  if os.IsNotExist(err){w.Write([]byte("null"));return true}
  if err!=nil||!json.Valid(data){http.Error(w,"respaldo no disponible",500);return true}
  w.Write(data)
 case "/library-save":
  data,err:=io.ReadAll(http.MaxBytesReader(w,r.Body,maxLibrary))
  if err!=nil{http.Error(w,"respaldo demasiado grande",413);return true}
  var envelope struct {App string `json:"app"`; Items map[string]string `json:"items"`}
  if json.Unmarshal(data,&envelope)!=nil||envelope.App!="DisenoElectrico-respaldo"||len(envelope.Items)==0{http.Error(w,"respaldo inválido",400);return true}
  if err=os.MkdirAll(dir,0700);err==nil{
   // Mantener la última copia válida antes de publicar la nueva.
   if old,e:=os.ReadFile(path);e==nil{
    if string(old)==string(data){w.Write([]byte("{}"));return true}
    err=writeProgram(filepath.Join(dir,"respaldo-anterior.json"),old)
   }else if !os.IsNotExist(e){err=e}
   if err==nil{err=writeProgram(path,data)}
  }
  if err!=nil{http.Error(w,"no se pudo escribir el respaldo",500);return true}
  w.Write([]byte("{}"))
 case "/migrate-edge","/migrate-chrome":
  if err:=launchLegacy(filepath.Join(s.dir,"DisenoElectrico.html"),r.URL.Path[len("/migrate-"):]);err!=nil{http.Error(w,"navegador no disponible",500);return true}
  w.Write([]byte("{}"))
 }
 return true
}
