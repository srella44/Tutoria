// Receptor local de TUTOR-ia. Tailscale Serve termina HTTPS dentro de la red privada.
package main

import (
	"crypto/rand"
	"crypto/sha256"
	"crypto/subtle"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"time"
	"unicode"
)

const origen = "https://tutoria.pretzhet.app"
const maxPDF = 32 << 20

type acta struct {
	Carpeta string
	Nombre  string
	Huella  string
	PDF     []byte
}
type receptor struct {
	raiz  *os.Root
	token string
	mu    sync.Mutex
}

func valido(a acta) bool {
	switch a.Carpeta {
	case "Familhes", "T’escoti", "Auti", "Claustre":
	default:
		return false
	}
	return len(a.Nombre) > 0 && len(a.Nombre) <= 210 && !strings.ContainsAny(a.Nombre, `/\:*?"<>|`) &&
		!strings.HasPrefix(a.Nombre, ".") && strings.IndexFunc(a.Nombre, unicode.IsControl) < 0 &&
		len(a.PDF) <= maxPDF && len(a.PDF) >= 5 && string(a.PDF[:5]) == "%PDF-" && fmt.Sprintf("%x", sha256.Sum256(a.PDF)) == a.Huella
}
func (s *receptor) guardar(a acta) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	if err := s.raiz.Mkdir(a.Carpeta, 0750); err != nil && !errors.Is(err, os.ErrExist) {
		return err
	}
	info, err := s.raiz.Lstat(a.Carpeta)
	if err != nil || !info.IsDir() {
		return errors.New("carpeta")
	}
	dir, err := s.raiz.OpenRoot(a.Carpeta)
	if err != nil {
		return err
	}
	defer dir.Close()
	for i := 1; i <= 1000; i++ {
		nombre := a.Nombre + ".pdf"
		if i > 1 {
			nombre = fmt.Sprintf("%s (%d).pdf", a.Nombre, i)
		}
		stat, e := dir.Lstat(nombre)
		if e == nil {
			if !stat.Mode().IsRegular() || stat.Size() != int64(len(a.PDF)) {
				continue
			}
			f, e := dir.Open(nombre)
			if e != nil {
				return e
			}
			h := sha256.New()
			_, e = io.Copy(h, io.LimitReader(f, maxPDF+1))
			f.Close()
			if e != nil {
				return e
			}
			if hex.EncodeToString(h.Sum(nil)) == a.Huella {
				return nil
			}
			continue
		}
		if !errors.Is(e, os.ErrNotExist) {
			return e
		}
		// Publicación atómica sin sustituir un PDF preexistente.
		tmp := ".tutoria-" + rand.Text() + ".tmp"
		f, e := dir.OpenFile(tmp, os.O_CREATE|os.O_EXCL|os.O_WRONLY, 0640)
		if e != nil {
			return e
		}
		defer dir.Remove(tmp)
		_, e = f.Write(a.PDF)
		if e == nil {
			e = f.Sync()
		}
		c := f.Close()
		if e != nil {
			return e
		}
		if c != nil {
			return c
		}
		e = dir.Link(tmp, nombre)
		if errors.Is(e, os.ErrExist) {
			continue
		}
		return e
	}
	return errors.New("nombres")
}
func (s *receptor) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Cache-Control", "no-store")
	if r.Header.Get("Origin") != origen || (r.URL.Path != "/v1/acta" && r.URL.Path != "/v1/estado") {
		w.WriteHeader(403)
		return
	}
	w.Header().Set("Access-Control-Allow-Origin", origen)
	if r.Method == "OPTIONS" {
		w.Header().Set("Access-Control-Allow-Methods", "POST, OPTIONS")
		w.Header().Set("Access-Control-Allow-Headers", "Authorization, Content-Type")
		w.Header().Set("Access-Control-Allow-Private-Network", "true")
		w.WriteHeader(204)
		return
	}
	if r.Method != "POST" || subtle.ConstantTimeCompare([]byte(r.Header.Get("Authorization")), []byte("Bearer "+s.token)) != 1 {
		w.WriteHeader(401)
		return
	}
	if r.URL.Path == "/v1/estado" {
		io.WriteString(w, "TUTOR-ia/1")
		return
	}
	var a acta
	if json.NewDecoder(http.MaxBytesReader(w, r.Body, 46<<20)).Decode(&a) != nil || !valido(a) {
		w.WriteHeader(400)
		return
	}
	if s.guardar(a) != nil {
		w.WriteHeader(503)
		return
	}
	io.WriteString(w, a.Huella)
}
func main() {
	if len(os.Args) == 2 && os.Args[1] == "clave" {
		fmt.Println(rand.Text())
		return
	}
	if len(os.Args) != 2 {
		log.Fatal("Falta configuración")
	}
	base := os.Args[1]
	leer := func(nombre string) string {
		b, e := os.ReadFile(filepath.Join(base, nombre))
		if e != nil {
			log.Fatal("Configuración inaccesible")
		}
		return strings.TrimSpace(string(b))
	}
	ruta := leer("destino")
	token := leer("clave")
	if len(token) < 26 || !filepath.IsAbs(ruta) || filepath.Base(ruta) != "amassades" {
		log.Fatal("Configuración incorrecta")
	}
	raiz, err := os.OpenRoot(ruta)
	if err != nil {
		log.Fatal("No se puede abrir amassades")
	}
	defer raiz.Close()
	srv := http.Server{Addr: "127.0.0.1:18743", Handler: &receptor{raiz: raiz, token: token}, ReadHeaderTimeout: 10 * time.Second, ReadTimeout: 2 * time.Minute, WriteTimeout: 2 * time.Minute, IdleTimeout: 30 * time.Second}
	log.Fatal(srv.ListenAndServe())
}
