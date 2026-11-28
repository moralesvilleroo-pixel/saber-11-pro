// Sin consola extra en Windows al abrir la app.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    saber11_pro_lib::run()
}
