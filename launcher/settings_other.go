//go:build !windows

package main

import "errors"

func configureUpdates(string) error {
	return errors.New("la ventana de configuración requiere Windows")
}
