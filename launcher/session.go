package main

import (
	"crypto/rand"
	"crypto/subtle"
	"encoding/hex"
	"encoding/json"
	"errors"
	"net"
	"net/http"
	"path/filepath"
	"strings"
	"sync"
	"time"
)

// Una sesión por ventana. El proyecto sigue en su URL file: habitual, sin
// migrar el almacenamiento del navegador. No se sirven archivos ni se reciben
// direcciones de descarga, rutas o comandos desde el navegador.
type updateStatus struct {
	Phase   string `json:"phase"`
	Version string `json:"version,omitempty"`
	Notes   string `json:"notes,omitempty"`
	Auto    bool   `json:"auto"`
	Message string `json:"message,omitempty"`
}

type updateSession struct {
	dir, active, token, host string
	mu                       sync.Mutex
	status                   updateStatus
	busy                     bool
	desktop                  bool
	libraryMu                sync.Mutex
	last                     time.Time
}

func (s *updateSession) start(manual bool) {
	s.mu.Lock()
	defer s.mu.Unlock()
	if s.busy || (!manual && !autoEnabled(s.dir)) {
		return
	}
	s.busy = true
	s.status = updateStatus{Phase: "checking"}
	go func() {
		v, err := fetchUpdate(s.dir, s.active, manual, func(phase, version, notes string) {
			s.mu.Lock()
			defer s.mu.Unlock()
			s.status = updateStatus{Phase: phase, Version: version, Notes: notes}
		})
		logUpdate(s.dir, v, err)
		s.mu.Lock()
		defer s.mu.Unlock()
		s.busy = false
		switch {
		case err != nil:
			s.status = updateStatus{Phase: "error", Message: updateMessage(err)}
		case v != "":
			s.status.Phase = "ready"
			s.status.Version = v
			s.active = v
		case !manual && !autoEnabled(s.dir):
			s.status = updateStatus{Phase: "idle"}
		default:
			s.status = updateStatus{Phase: "current", Version: s.active}
		}
	}()
}

func updateMessage(err error) string {
	var ne net.Error
	switch {
	case errors.As(err, &ne):
		return "No se pudo conectar. Revise su conexión y vuelva a intentarlo."
	case strings.Contains(err.Error(), "SHA-256"), strings.Contains(err.Error(), "huella"), strings.Contains(err.Error(), "incompleto"):
		return "La descarga no pasó la verificación. Se conserva la versión actual."
	default:
		return "No se pudo completar la actualización. Puede seguir trabajando y volver a intentarlo."
	}
}

func (s *updateSession) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Cache-Control", "no-store")
	if r.Host != s.host || r.Header.Get("Origin") != "null" {
		w.WriteHeader(http.StatusForbidden)
		return
	}
	w.Header().Set("Access-Control-Allow-Origin", "null")
	if r.Method == http.MethodOptions {
		w.Header().Set("Access-Control-Allow-Methods", "POST")
		w.Header().Set("Access-Control-Allow-Headers", "X-DE-Session")
		w.WriteHeader(http.StatusNoContent)
		return
	}
	if r.Method != http.MethodPost || subtle.ConstantTimeCompare([]byte(r.Header.Get("X-DE-Session")), []byte(s.token)) != 1 {
		w.WriteHeader(http.StatusForbidden)
		return
	}
	if s.desktop && s.serveLibrary(w, r) { return }
	switch r.URL.Path {
	case "/status":
	case "/refresh":
		s.start(false)
	case "/check":
		s.start(true)
	case "/enable", "/disable":
		enabled := r.URL.Path == "/enable"
		if err := setAuto(s.dir, enabled); err != nil {
			w.WriteHeader(http.StatusInternalServerError)
			return
		}
		if enabled {
			s.start(false)
		}
	default:
		w.WriteHeader(http.StatusNotFound)
		return
	}
	s.mu.Lock()
	s.last = time.Now()
	st := s.status
	s.mu.Unlock()
	st.Auto = autoEnabled(s.dir)
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(st)
}

// El secreto efímero viaja en el fragmento de la URL, nunca al servidor remoto.
func openSession(dir, active string) (string, func(), error) {
	return createSession(dir, active, false)
}

func openDesktopSession(dir, active string) (string, func(), error) {
	return createSession(dir, active, true)
}

func createSession(dir, active string, desktop bool) (string, func(), error) {
	key := make([]byte, 32)
	if _, err := rand.Read(key); err != nil {
		return "", nil, err
	}
	ln, err := net.Listen("tcp4", "127.0.0.1:0")
	if err != nil {
		return "", nil, err
	}
	host := ln.Addr().String()
	s := &updateSession{dir: dir, active: active, host: host, desktop: desktop, token: hex.EncodeToString(key), last: time.Now(), status: updateStatus{Phase: "idle"}}
	srv := &http.Server{Handler: s, ReadHeaderTimeout: 4 * time.Second, IdleTimeout: 10 * time.Second, WriteTimeout: 60 * time.Second, MaxHeaderBytes: 8192}
	done := make(chan struct{})
	go func() { defer close(done); _ = srv.Serve(ln) }()
	s.start(false)
	wait := func() {
		if desktop { _ = srv.Close(); return }
		ticker := time.NewTicker(15 * time.Second)
		defer ticker.Stop()
		defer srv.Close()
		for {
			select {
			case <-done:
				return
			case <-ticker.C:
				s.mu.Lock()
				expired := !s.busy && time.Since(s.last) > 3*time.Minute
				s.mu.Unlock()
				if expired {
					return
				}
			}
		}
	}
	return "#de=" + strings.TrimPrefix(host, "127.0.0.1:") + "." + s.token, wait, nil
}

func logUpdate(dir, v string, err error) {
	now := time.Now().Format(time.RFC3339)
	if err != nil {
		_ = writeProgram(filepath.Join(dir, "actualizacion-error.txt"), []byte(now+" "+err.Error()))
	} else if v != "" {
		_ = writeProgram(filepath.Join(dir, "actualizacion.txt"), []byte(now+" descargada v"+v))
	}
}
