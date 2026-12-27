//go:build !windows

package main

import "errors"

func launch(file, base, updated string, automatic bool, fragment string) error {
 return errors.New("la ventana WebView2 requiere Windows")
}
func showLaunchError(err error) {}
func launchLegacy(file, browser string) error {return errors.New("la migración de navegador requiere Windows")}
