package main

import (
	"bytes"
	"encoding/json"
	"net/http/httptest"
	"os"
	"os/exec"
	"testing"
	"time"
)

func TestSessionAccess(t *testing.T) {
	s := &updateSession{dir: t.TempDir(), host: "127.0.0.1:45678", token: "secret"}
	for _, tc := range []struct {
		method, host, origin, token, path string
		want                              int
	}{
		{"OPTIONS", s.host, "null", "", "/status", 204},
		{"POST", s.host, "null", s.token, "/status", 200},
		{"POST", "example.org", "null", s.token, "/disable", 403},
		{"POST", s.host, "https://example.org", s.token, "/disable", 403},
		{"POST", s.host, "null", "", "/disable", 403},
		{"GET", s.host, "null", s.token, "/disable", 403},
		{"POST", s.host, "null", s.token, "/other", 404},
	} {
		r := httptest.NewRequest(tc.method, "http://"+tc.host+tc.path, nil)
		r.Header.Set("Origin", tc.origin)
		r.Header.Set("X-DE-Session", tc.token)
		w := httptest.NewRecorder()
		s.ServeHTTP(w, r)
		if w.Code != tc.want || !autoEnabled(s.dir) {
			t.Fatalf("%s %s: %d", tc.method, tc.path, w.Code)
		}
	}
}

func TestSessionManual(t *testing.T) {
	dir := t.TempDir()
	if err := setAuto(dir, false); err != nil {
		t.Fatal(err)
	}
	html := fakeHTML("99.0.0")
	fakeServer(t, "99.0.0", html, shaHex(html), "")
	s := &updateSession{dir: dir, host: "127.0.0.1:34567", token: "secret", active: versionOf(page), status: updateStatus{Phase: "idle"}}
	post := func(path string) updateStatus {
		r := httptest.NewRequest("POST", "http://"+s.host+path, nil)
		r.Header.Set("Origin", "null")
		r.Header.Set("X-DE-Session", s.token)
		w := httptest.NewRecorder()
		s.ServeHTTP(w, r)
		var status updateStatus
		if w.Code != 200 || json.Unmarshal(w.Body.Bytes(), &status) != nil {
			t.Fatalf("falló %s", path)
		}
		return status
	}
	wait := func() updateStatus {
		for i := 0; i < 500; i++ {
			st := post("/status")
			if st.Phase == "ready" || st.Phase == "current" || st.Phase == "error" {
				return st
			}
			time.Sleep(10 * time.Millisecond)
		}
		t.Fatal("tiempo agotado")
		return updateStatus{}
	}
	s.start(false)
	if st := post("/status"); st.Auto || st.Phase != "idle" {
		t.Fatal(st)
	}
	post("/check")
	if st := wait(); st.Phase != "ready" || st.Auto || st.Version != "99.0.0" {
		t.Fatal(st)
	}
	if _, v, _, err := prepare(dir); err != nil || v != "99.0.0" {
		t.Fatal(v, err)
	}
	if !post("/enable").Auto || wait().Phase != "current" {
		t.Fatal("activar")
	}
	if post("/disable").Auto || autoEnabled(dir) {
		t.Fatal("desactivar")
	}
}

func TestSessionRejectsBadUpdate(t *testing.T) {
	dir := t.TempDir()
	html := fakeHTML("99.0.0")
	fakeServer(t, "99.0.0", html, shaHex(page), "")
	file, v, _, err := prepare(dir)
	if err != nil {
		t.Fatal(err)
	}
	phases := ""
	_, err = fetchUpdate(dir, v, true, func(phase, version, notes string) { phases += phase + " " })
	got, readErr := os.ReadFile(file)
	if err == nil || readErr != nil || !bytes.Equal(got, page) || phases != "downloading verifying " {
		t.Fatal("una descarga alterada no debe llegar a lista", err, phases)
	}
}

// La prueba de Windows usa un perfil temporal de Edge y un servidor de
// versiones local, sin publicar archivos de prueba en GitHub.
func TestBrowserUpdate(t *testing.T) {
	if os.Getenv("DE_EDGE_TEST") != "1" {
		t.Skip("requiere Edge y Playwright")
	}
	dir := t.TempDir()
	file, v, _, err := prepare(dir)
	if err != nil {
		t.Fatal(err)
	}
	if err := setAuto(dir, false); err != nil {
		t.Fatal(err)
	}
	html := bytes.Replace(page, []byte("const APP_VERSION='"+v+"'"), []byte("const APP_VERSION='99.1.2'"), 1)
	fakeServer(t, "99.1.2", html, shaHex(html), "")
	fragment, _, err := openSession(dir, v)
	if err != nil {
		t.Fatal(err)
	}
	cmd := exec.Command("node", "../tests/actualizacion-edge.js", programURL(file, "", false)+fragment)
	if out, err := cmd.CombinedOutput(); err != nil {
		t.Fatalf("%v: %s", err, out)
	}
	if _, active, _, err := prepare(dir); err != nil || active != "99.1.2" || autoEnabled(dir) {
		t.Fatal(active, err)
	}
}
