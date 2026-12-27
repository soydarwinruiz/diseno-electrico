package main

import (
 "net/http/httptest"
 "os"
 "path/filepath"
 "strings"
 "testing"
)

func TestDesktopLibrary(t *testing.T){
 s:=&updateSession{dir:t.TempDir(),host:"127.0.0.1:45678",token:"secret",desktop:true}
 call:=func(path,body,token string)*httptest.ResponseRecorder{
  r:=httptest.NewRequest("POST","http://"+s.host+path,strings.NewReader(body))
  r.Header.Set("Origin","null");r.Header.Set("X-DE-Session",token)
  w:=httptest.NewRecorder();s.ServeHTTP(w,r);return w
 }
 a:=`{"app":"DisenoElectrico-respaldo","items":{"p":"{}"}}`
 b:=`{"app":"DisenoElectrico-respaldo","items":{"p":"{\"x\":1}"}}`
 if w:=call("/library-load","","secret");w.Code!=200||w.Body.String()!="null"{t.Fatal(w.Code,w.Body.String())}
 if w:=call("/library-save",a,"bad");w.Code!=403{t.Fatal(w.Code)}
 if w:=call("/library-save",a,"secret");w.Code!=200{t.Fatal(w.Code,w.Body.String())}
 if w:=call("/library-save","{}","secret");w.Code!=400{t.Fatal(w.Code)}
 if w:=call("/library-save",b,"secret");w.Code!=200{t.Fatal(w.Code,w.Body.String())}
 if w:=call("/library-load","","secret");w.Body.String()!=b{t.Fatal(w.Body.String())}
 old,err:=os.ReadFile(filepath.Join(s.dir,"Biblioteca","respaldo-anterior.json"));if err!=nil||string(old)!=a{t.Fatal(err,string(old))}
 s.desktop=false
 if w:=call("/library-load","","secret");w.Code!=404{t.Fatal(w.Code)}
}
