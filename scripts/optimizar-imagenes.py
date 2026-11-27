#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
Optimizacion de imagenes de Mr. WuauWuau Golosinas.

Convierte los anexos pesados a WebP reduciendo dimensiones sin perder calidad
visible. Uso:

    python scripts/optimizar-imagenes.py              # genera .webp
    python scripts/optimizar-imagenes.py --borrar     # ademas elimina el original
    python scripts/optimizar-imagenes.py --solo historias

Requiere Pillow con soporte WebP (Pillow >= 9).
"""
import argparse
import json
import os
import sys
from pathlib import Path

try:
    from PIL import Image
except ImportError:
    sys.exit("Falta Pillow. Instala con: python -m pip install pillow")

RAIZ = Path(__file__).resolve().parent.parent
PICTURES = RAIZ / "apps" / "web" / "public" / "assets" / "pictures"

# (carpeta, ancho_max, calidad, lossless, extensiones)
PERFILES = {
    "historias": (1600, 80, False, {".jpg", ".jpeg", ".png"}),
    "catalogo": (1400, 86, False, {".png", ".jpg", ".jpeg"}),
    "contacto": (1600, 86, False, {".png", ".jpg", ".jpeg"}),
}

# Logos con texto: lossless para no difuminar bordes.
LOSSLESS = {
    "Title01.png",
    "Titlespecial.png",
    "TITULO_GOMICHELADA.png",
}


def convertir(archivo: Path, ancho_max: int, calidad: int, lossless: bool) -> dict:
    antes = archivo.stat().st_size
    destino = archivo.with_suffix(".webp")
    with Image.open(archivo) as im:
        tiene_alfa = im.mode in ("RGBA", "LA") or (im.mode == "P" and "transparency" in im.info)
        ancho, alto = im.size
        if ancho > ancho_max:
            alto = round(alto * (ancho_max / ancho))
            im = im.resize((ancho_max, alto), Image.LANCZOS)

        opciones = {"method": 6}
        if lossless:
            opciones.update({"lossless": True, "quality": 100})
        else:
            opciones.update({"quality": calidad, "alpha_quality": 90})
            # WebP con alfa usa lossless si se pide; con quality mantiene transparencia.
        if im.mode not in ("RGB", "RGBA"):
            im = im.convert("RGBA" if tiene_alfa else "RGB")
        im.save(destino, "WEBP", **opciones)

    despues = destino.stat().st_size
    return {
        "origen": archivo.name,
        "destino": destino.name,
        "antes": antes,
        "despues": despues,
        "ahorro_pct": round((1 - despues / antes) * 100, 1) if antes else 0,
        "dimensiones": f"{ancho}x{alto}" if "ancho" in dir() else "",
    }


def main() -> int:
    ap = argparse.ArgumentParser(description="Convierte anexos a WebP")
    ap.add_argument("--borrar", action="store_true", help="elimina el archivo original tras convertir")
    ap.add_argument("--solo", choices=sorted(PERFILES), help="procesa solo una carpeta")
    args = ap.parse_args()

    if not PICTURES.exists():
        sys.exit(f"No existe {PICTURES}")

    resultados = []
    total_antes = total_despues = 0

    carpetas = [args.solo] if args.solo else list(PERFILES)
    for carpeta in carpetas:
        ancho_max, calidad, lossless_def, extensiones = PERFILES[carpeta]
        directorio = PICTURES / carpeta
        if not directorio.exists():
            print(f"[omitida] {carpeta}: no existe")
            continue
        archivos = sorted(p for p in directorio.iterdir() if p.is_file() and p.suffix.lower() in extensiones)
        print(f"\n[{carpeta}] {len(archivos)} archivos")
        for archivo in archivos:
            try:
                info = convertir(archivo, ancho_max, calidad, archivo.name in LOSSLESS or lossless_def)
            except Exception as e:  # noqa: BLE001
                print(f"  ERROR {archivo.name}: {e}")
                continue
            resultados.append({"carpeta": carpeta, **info})
            total_antes += info["antes"]
            total_despues += info["despues"]
            print(f"  {info['origen']:<34} {info['antes']/1024:8.1f} KB -> {info['despues']/1024:7.1f} KB  (-{info['ahorro_pct']}%)")
            if args.borrar and info["despues"] > 0:
                archivo.unlink()

    if resultados:
        mb_a = total_antes / (1024 * 1024)
        mb_d = total_despues / (1024 * 1024)
        ahorro = (1 - total_despues / total_antes) * 100 if total_antes else 0
        print(f"\nTOTAL: {mb_a:.2f} MB -> {mb_d:.2f} MB  (ahorro {ahorro:.1f}%)")
        reporte = RAIZ / "docs" / "inventario" / "optimizacion-imagenes.json"
        reporte.write_text(
            json.dumps({"generado": __import__("datetime").datetime.now().isoformat(timespec="seconds"), "archivos": resultados},
                       ensure_ascii=False, indent=2),
            encoding="utf-8",
        )
        print(f"Reporte: {reporte.relative_to(RAIZ)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
