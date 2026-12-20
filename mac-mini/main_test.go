package main

import (
	"bytes"
	"crypto/sha256"
	"encoding/json"
	"fmt"
	"net/http/httptest"
	"os"
	"path/filepath"
	"testing"
)

func TestRecepcion(t *testing.T) {
	base := t.TempDir()
	r, e := os.OpenRoot(base)
	if e != nil {
		t.Fatal(e)
	}
	defer r.Close()
	s := &receptor{raiz: r, token: "test"}
	llamar := func(method, origin, key, path string, a acta) *httptest.ResponseRecorder {
		b, _ := json.Marshal(a)
		req := httptest.NewRequest(method, path, bytes.NewReader(b))
		req.Header.Set("Origin", origin)
		req.Header.Set("Authorization", "Bearer "+key)
		w := httptest.NewRecorder()
		s.ServeHTTP(w, req)
		return w
	}
	a := acta{Carpeta: "Claustre", Nombre: "Cicle de març", PDF: []byte("%PDF-1.4\n%%EOF")}
	a.Huella = fmt.Sprintf("%x", sha256.Sum256(a.PDF))
	post := func(a acta) *httptest.ResponseRecorder { return llamar("POST", origen, "test", "/v1/acta", a) }
	if llamar("OPTIONS", origen, "", "/v1/acta", a).Code != 204 || llamar("POST", origen, "test", "/v1/estado", a).Body.String() != "TUTOR-ia/1" {
		t.Fatal("CORS")
	}
	if llamar("POST", "https://example.org", "test", "/v1/acta", a).Code != 403 || llamar("POST", origen, "", "/v1/acta", a).Code != 401 || llamar("GET", origen, "test", "/v1/acta", a).Code != 401 {
		t.Fatal("Acceso")
	}
	mal := a
	mal.Nombre = "../prueba"
	if post(mal).Code != 400 {
		t.Fatal("Ruta")
	}
	mal = a
	mal.Carpeta = "Personal"
	if post(mal).Code != 400 {
		t.Fatal("Carpeta")
	}
	mal = a
	mal.Huella = "x"
	if post(mal).Code != 400 {
		t.Fatal("Huella")
	}
	if post(a).Body.String() != a.Huella || post(a).Body.String() != a.Huella {
		t.Fatal("Guardar")
	}
	b := a
	b.PDF = []byte("%PDF-1.5\n%%EOF")
	b.Huella = fmt.Sprintf("%x", sha256.Sum256(b.PDF))
	if post(b).Code != 200 {
		t.Fatal("Otra acta")
	}
	files, _ := os.ReadDir(filepath.Join(base, "Claustre"))
	if len(files) != 2 {
		t.Fatal("Duplicados")
	}
	for n, datos := range map[string][]byte{"Cicle de març.pdf": a.PDF, "Cicle de març (2).pdf": b.PDF} {
		f, err := os.ReadFile(filepath.Join(base, "Claustre", n))
		if err != nil || !bytes.Equal(f, datos) {
			t.Fatal(n)
		}
	}
	os.Symlink(t.TempDir(), filepath.Join(base, "Auti"))
	a.Carpeta = "Auti"
	if post(a).Code != 503 {
		t.Fatal("Enlace")
	}
}
