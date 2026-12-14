package main

import (
	"errors"
	"syscall"
	"unsafe"
)

func configureUpdates(dir string) error {
	const (
		yesNoCancel = 3
		info        = 0x40
		defaultNo   = 0x100
		yes         = 6
		no          = 7
	)
	dialog := syscall.NewLazyDLL("user32.dll").NewProc("MessageBoxW")
	show := func(body string, flags uintptr) uintptr {
		title, _ := syscall.UTF16PtrFromString("Diseño Eléctrico · Actualizaciones")
		text, _ := syscall.UTF16PtrFromString(body)
		result, _, _ := dialog.Call(0, uintptr(unsafe.Pointer(text)), uintptr(unsafe.Pointer(title)), flags)
		return result
	}
	state, flags := "activadas", uintptr(yesNoCancel|info)
	if !autoEnabled(dir) {
		state = "desactivadas"
		flags |= defaultNo
	}
	choice := show("Actualizaciones automáticas "+state+".\n\n¿Desea recibir actualizaciones al abrir Diseño Eléctrico?\n\nElija «Sí» para descargar versiones nuevas desde GitHub en segundo plano. Puede aplicarlas desde Ayuda o en la siguiente apertura.\n\nElija «No» para desactivar las consultas y descargas automáticas. Puede buscar versiones desde Ayuda.\n\nCon «Cancelar» se conserva la configuración actual.", flags)
	if choice == 0 {
		return errors.New("no se pudo mostrar la configuración")
	}
	if choice != yes && choice != no {
		return nil
	}
	if err := setAuto(dir, choice == yes); err != nil {
		show("No se pudo guardar la preferencia de actualizaciones.", 0x10)
		return err
	}
	return nil
}
