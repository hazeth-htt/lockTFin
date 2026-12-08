#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    lock_tf_in_lib::run();
}
