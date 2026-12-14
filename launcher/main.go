// Lanzador para Windows: abre el Diseño Eléctrico en una ventana propia de Microsoft Edge
// (modo aplicación, sin barra de direcciones). El HTML va incrustado dentro del .exe.
//
// Actualización automática: al abrir, el programa arranca de inmediato con la mejor versión
// disponible y, en segundo plano, consulta las Releases de GitHub. Si hay una versión más nueva,
// descarga el ZIP, extrae DisenoElectrico.html y permite aplicarlo desde la ventana o en la próxima apertura.
// El instalador y el acceso directo de configuración comparten la preferencia del usuario.
package main

import (
	"archive/zip"
	"bytes"
	"crypto/sha256"
	_ "embed"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"strconv"
	"strings"
	"time"
)

//go:embed DisenoElectrico.html
var page []byte

const defaultReleaseURL = "https://api.github.com/repos/soydarwinruiz/diseno-electrico/releases/latest"

var verRe = regexp.MustCompile(`const APP_VERSION='([0-9.]+)'`)

func versionOf(html []byte) string {
	m := verRe.FindSubmatch(html)
	if m == nil {
		return "0"
	}
	return string(m[1])
}

// newer devuelve true si a es una versión mayor que b (formato 1.2.3).
func newer(a, b string) bool {
	pa, pb := strings.Split(strings.TrimPrefix(a, "v"), "."), strings.Split(strings.TrimPrefix(b, "v"), ".")
	for i := 0; i < 3; i++ {
		var x, y int
		if i < len(pa) {
			x, _ = strconv.Atoi(pa[i])
		}
		if i < len(pb) {
			y, _ = strconv.Atoi(pb[i])
		}
		if x != y {
			return x > y
		}
	}
	return false
}

func readText(p string) string {
	b, err := os.ReadFile(p)
	if err != nil {
		return ""
	}
	return strings.TrimSpace(string(b))
}

// prepare escribe el HTML activo y devuelve su ruta, su versión y la versión con la que se abrió la vez anterior.
func prepare(dir string) (string, string, string, error) {
	if err := os.MkdirAll(dir, 0o755); err != nil {
		return "", "", "", err
	}
	file := filepath.Join(dir, "DisenoElectrico.html")
	embedded := versionOf(page)
	cached := readText(filepath.Join(dir, "version.txt"))
	active := embedded
	if cached != "" && newer(cached, embedded) {
		sum := readText(filepath.Join(dir, "programa.sha256"))
		if b, err := os.ReadFile(file); err == nil && sum != "" && verify(b, cached, sum) == nil {
			active = cached // usar la actualización descargada antes
		}
	}
	if active == embedded {
		if err := writeProgram(file, page); err != nil {
			return "", "", "", err
		}
		if err := os.WriteFile(filepath.Join(dir, "version.txt"), []byte(embedded), 0o644); err != nil {
			return "", "", "", err
		}
	}
	last := readText(filepath.Join(dir, "ultima-apertura.txt"))
	if err := os.WriteFile(filepath.Join(dir, "ultima-apertura.txt"), []byte(active), 0o644); err != nil {
		return "", "", "", err
	}
	return file, active, last, nil
}

// writeProgram publishes a fully written file from the same directory.
func writeProgram(path string, html []byte) error {
	f, err := os.CreateTemp(filepath.Dir(path), ".diseno-*.html")
	if err != nil {
		return err
	}
	defer os.Remove(f.Name())
	_, writeErr := f.Write(html)
	closeErr := f.Close()
	if writeErr != nil {
		return writeErr
	}
	if closeErr != nil {
		return closeErr
	}
	return os.Rename(f.Name(), path)
}

func programURL(file, updatedTo string, automatic bool) string {
	u := &url.URL{Scheme: "file", Path: "/" + filepath.ToSlash(file)}
	q := url.Values{"exe": {"1"}}
	q.Set("auto", strconv.FormatBool(automatic))
	if updatedTo != "" {
		q.Set("actualizado", updatedTo)
	}
	u.RawQuery = q.Encode()
	return u.String()
}

func launch(file, base, updatedTo string, automatic bool, fragment string) error {
	u := programURL(file, updatedTo, automatic) + fragment
	browsers := []string{
		filepath.Join(os.Getenv("ProgramFiles(x86)"), `Microsoft\Edge\Application\msedge.exe`),
		filepath.Join(os.Getenv("ProgramFiles"), `Microsoft\Edge\Application\msedge.exe`),
		filepath.Join(base, `Microsoft\Edge\Application\msedge.exe`),
		filepath.Join(os.Getenv("ProgramFiles"), `Google\Chrome\Application\chrome.exe`),
		filepath.Join(os.Getenv("ProgramFiles(x86)"), `Google\Chrome\Application\chrome.exe`),
		filepath.Join(base, `Google\Chrome\Application\chrome.exe`),
	}
	for _, b := range browsers {
		if st, err := os.Stat(b); err == nil && !st.IsDir() {
			if exec.Command(b, "--app="+u, "--window-size=1440,900").Start() == nil {
				return nil
			}
		}
	}
	return exec.Command("rundll32", "url.dll,FileProtocolHandler", u).Start()
}

const optOutFile = "no-actualizar.txt"

func autoEnabled(dir string) bool {
	_, err := os.Stat(filepath.Join(dir, optOutFile))
	return os.IsNotExist(err)
}

func setAuto(dir string, enabled bool) error {
	path := filepath.Join(dir, optOutFile)
	if enabled {
		err := os.Remove(path)
		if os.IsNotExist(err) {
			return nil
		}
		return err
	}
	if err := os.MkdirAll(dir, 0o755); err != nil {
		return err
	}
	f, err := os.OpenFile(path, os.O_CREATE|os.O_EXCL|os.O_WRONLY, 0o644)
	if os.IsExist(err) {
		return nil
	}
	if err != nil {
		return err
	}
	return f.Close()
}

type release struct {
	Body   string `json:"body"`
	Tag    string `json:"tag_name"`
	Assets []struct {
		Name string `json:"name"`
		URL  string `json:"browser_download_url"`
	} `json:"assets"`
}

// allowedURL limita las descargas a GitHub (o al servidor de prueba indicado en DE_UPDATE_URL).
func allowedURL(u string) bool {
	p, err := url.Parse(u)
	if err != nil {
		return false
	}
	if t := os.Getenv("DE_UPDATE_URL"); t != "" {
		if q, e := url.Parse(t); e == nil && q.Host == p.Host {
			return true
		}
	}
	return p.Scheme == "https" && (p.Host == "github.com" || strings.HasSuffix(p.Host, ".githubusercontent.com"))
}

func download(client *http.Client, u string, max int64) ([]byte, error) {
	if !allowedURL(u) {
		return nil, errors.New("dirección de descarga no permitida: " + u)
	}
	r, err := client.Get(u)
	if err != nil {
		return nil, err
	}
	defer r.Body.Close()
	if r.StatusCode != 200 {
		return nil, errors.New("descarga " + r.Status)
	}
	b, err := io.ReadAll(io.LimitReader(r.Body, max+1))
	if int64(len(b)) > max {
		return nil, errors.New("descarga demasiado grande")
	}
	return b, err
}

// verify comprueba que el programa descargado esté completo y coincida con la huella SHA-256 publicada.
func verify(html []byte, tag, sum string) error {
	if versionOf(html) != tag {
		return errors.New("la versión del archivo no coincide")
	}
	if !bytes.HasSuffix(bytes.TrimSpace(html), []byte("</html>")) {
		return errors.New("el archivo descargado está incompleto")
	}
	if sum == "" {
		if !newer("2.1.0", tag) {
			return errors.New("la versión no publica su huella SHA-256")
		}
		return nil
	}
	h := sha256.Sum256(html)
	if !strings.EqualFold(hex.EncodeToString(h[:]), sum) {
		return errors.New("la huella SHA-256 no coincide: descarga dañada o alterada")
	}
	return nil
}

// update descarga la versión nueva si existe y la deja en dir. Devuelve la versión instalada o "".
func update(dir, active string) (string, error) {
	return fetchUpdate(dir, active, false, func(string, string, string) {})
}

func fetchUpdate(dir, active string, manual bool, progress func(string, string, string)) (string, error) {
	if !manual && !autoEnabled(dir) {
		return "", nil
	}
	api := os.Getenv("DE_UPDATE_URL")
	if api == "" {
		api = defaultReleaseURL
	}
	client := &http.Client{Timeout: 15 * time.Second, CheckRedirect: func(req *http.Request, via []*http.Request) error {
		if len(via) > 5 || !allowedURL(req.URL.String()) {
			return errors.New("redirección no permitida")
		}
		return nil
	}}
	req, err := http.NewRequest("GET", api, nil)
	if err != nil {
		return "", err
	}
	req.Header.Set("Accept", "application/vnd.github+json")
	req.Header.Set("User-Agent", "DisenoElectrico-actualizador")
	res, err := client.Do(req)
	if err != nil {
		return "", err
	}
	defer res.Body.Close()
	if res.StatusCode != 200 {
		return "", errors.New("respuesta " + res.Status)
	}
	var rel release
	if err := json.NewDecoder(io.LimitReader(res.Body, 1<<20)).Decode(&rel); err != nil {
		return "", err
	}
	tag := strings.TrimPrefix(rel.Tag, "v")
	if !regexp.MustCompile(`^[0-9]{1,6}\.[0-9]{1,6}\.[0-9]{1,6}$`).MatchString(tag) {
		return "", errors.New("versión inválida")
	}
	if !newer(tag, active) {
		return "", nil
	}
	zipURL, sumURL := "", ""
	for _, a := range rel.Assets {
		if a.Name == "DisenoElectrico-v"+tag+"-Windows.zip" {
			zipURL = a.URL
		}
		if a.Name == "DisenoElectrico-v"+tag+".sha256" {
			sumURL = a.URL
		}
	}
	if zipURL == "" {
		return "", errors.New("la release no tiene ZIP")
	}
	notes, _, _ := strings.Cut(rel.Body, "\n---")
	progress("downloading", tag, strings.TrimSpace(notes))
	client.Timeout = 120 * time.Second
	sum := ""
	if sumURL != "" {
		b, err := download(client, sumURL, 4096)
		if err != nil {
			return "", err
		}
		f := strings.Fields(string(b))
		if len(f) == 0 || len(f[0]) != 64 {
			return "", errors.New("archivo de huella inválido")
		}
		sum = f[0]
	}
	data, err := download(client, zipURL, 64<<20)
	if err != nil {
		return "", err
	}
	progress("verifying", tag, strings.TrimSpace(notes))
	z, err := zip.NewReader(bytes.NewReader(data), int64(len(data)))
	if err != nil {
		return "", err
	}
	for _, f := range z.File {
		if f.Name == "DisenoElectrico/DisenoElectrico.html" {
			if f.UncompressedSize64 > 32<<20 {
				return "", errors.New("programa demasiado grande")
			}
			rc, err := f.Open()
			if err != nil {
				return "", err
			}
			html, err := io.ReadAll(io.LimitReader(rc, 32<<20))
			rc.Close()
			if err != nil {
				return "", err
			}
			if err := verify(html, tag, sum); err != nil {
				return "", err
			}
			if !manual && !autoEnabled(dir) {
				return "", nil
			}
			// Otra ventana puede haber obtenido una versión más reciente durante la descarga.
			if current := readText(filepath.Join(dir, "version.txt")); newer(current, tag) {
				return "", nil
			}
			if err := writeProgram(filepath.Join(dir, "DisenoElectrico.html"), html); err != nil {
				return "", err
			}
			// Publicar la versión al final. Si la escritura se interrumpe, prepare
			// descarta el conjunto incompleto y usa la copia incrustada.
			if err := writeProgram(filepath.Join(dir, "programa.sha256"), []byte(sum)); err != nil {
				return "", err
			}
			if err := writeProgram(filepath.Join(dir, "version.txt"), []byte(tag)); err != nil {
				return "", err
			}
			return tag, nil
		}
	}
	return "", errors.New("el ZIP no contiene el programa")
}

func reportLaunchError(base string, err error) {
	fmt.Fprintln(os.Stderr, err)
	if os.WriteFile(filepath.Join(base, "DisenoElectrico-error.txt"), []byte(err.Error()+"\n"), 0o644) != nil {
		_ = os.WriteFile(filepath.Join(os.TempDir(), "DisenoElectrico-error.txt"), []byte(err.Error()+"\n"), 0o644)
	}
}

func main() {
	base := os.Getenv("LOCALAPPDATA")
	if base == "" {
		base = os.TempDir()
	}
	dir := filepath.Join(base, "DisenoElectrico")
	if len(os.Args) == 2 {
		var err error
		switch os.Args[1] {
		case "--actualizaciones":
			err = configureUpdates(dir)
		case "--auto=si", "--auto=no":
			err = setAuto(dir, os.Args[1] == "--auto=si")
		default:
			os.Exit(2)
		}
		if err != nil {
			reportLaunchError(base, err)
			os.Exit(1)
		}
		return
	}
	file, active, last, err := prepare(dir)
	if err != nil {
		reportLaunchError(base, fmt.Errorf("preparar el programa: %w", err))
		os.Exit(1)
	}
	updated := ""
	if last != "" && newer(active, last) {
		updated = active
	}
	if os.Getenv("DE_NO_LAUNCH") == "" {
		fragment, wait, sessionErr := openSession(dir, active)
		if err := launch(file, base, updated, autoEnabled(dir), fragment); err != nil {
			reportLaunchError(base, fmt.Errorf("abrir el programa: %w", err))
			os.Exit(1)
		}
		if sessionErr == nil {
			wait()
			return
		}
	}
	// Modo sin ventana o sin puerto local disponible.
	v, err := update(dir, active)
	logUpdate(dir, v, err)
}
