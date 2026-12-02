"""Gera, com uma única voz, o áudio dos capítulos revisados do catálogo.

Dependências: kokoro-onnx, soundfile e numpy. Os pesos Kokoro-82M e as vozes
são distribuídos pelo projeto kokoro-onnx (release model-files-v1.0).
Uso: python scripts/gerar-narracoes.py catalogo.json modelo.onnx vozes.bin
O JSON contém uma lista de pontos com id e capitulos (ano, texto e old opcional).
"""
import argparse
import json
import os
from pathlib import Path
import re
import unicodedata

import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro
import onnxruntime as ort


def assinatura(texto):
    valor = 2166136261
    normalizado = unicodedata.normalize("NFC", " ".join(texto.split()))
    for caractere in normalizado:
        valor = ((valor ^ ord(caractere)) * 16777619) & 0xFFFFFFFF
    return f"{valor:08x}"


def gerar(catalogo, modelo, vozes, amostra=False, lote=None):
    raiz = Path(__file__).resolve().parents[1]
    pasta = raiz / "assets" / "narracao"
    pasta.mkdir(exist_ok=True)
    opcoes = ort.SessionOptions()
    opcoes.intra_op_num_threads = 4
    sessao = ort.InferenceSession(modelo, sess_options=opcoes, providers=["CPUExecutionProvider"])
    narrador = Kokoro.from_session(sessao, vozes)
    itens = json.loads(Path(catalogo).read_text(encoding="utf-8-sig"))
    registros = []
    for posicao, ponto in enumerate(itens):
        if lote and not lote[0] <= posicao < lote[1]:
            continue
        id_ponto = ponto["id"]
        if not re.fullmatch(r"[a-z0-9-]+", id_ponto):
            raise ValueError(f"ID de ponto inválido: {id_ponto}")
        faixas = []
        for indice, capitulo in enumerate(ponto["capitulos"]):
            texto = capitulo["texto"]
            qualidade = assinatura(texto)
            # Guarde somente MP3 final para retomar um lote interrompido.
            arquivo = pasta / f"{id_ponto}-{indice + 1}-{qualidade}.mp3"
            if not arquivo.is_file():
                fala = texto.replace("–", ", ").replace("—", ", ")
                amostras, hz = narrador.create(fala, voice="pf_dora", lang="pt-br", speed=0.95)
                if not len(amostras) or not np.all(np.isfinite(amostras)) or float(np.max(np.abs(amostras))) < 0.01:
                    raise ValueError(f"Narração sem áudio: {arquivo.name}")
                amostras = np.pad(amostras, (int(hz * 0.08), int(hz * 0.22)))
                temporario = arquivo.with_suffix(f".{os.getpid()}.tmp")
                sf.write(temporario, amostras, hz, format="MP3", bitrate_mode="CONSTANT", compression_level=0.55)
                temporario.replace(arquivo)
            print(arquivo.name, round(sf.info(arquivo).duration, 1), flush=True)
            if amostra:
                return
            anterior = assinatura(capitulo.get("old", texto))
            faixas.append(
                "    { "
                + f"assinatura: {json.dumps(qualidade)}, anterior: {json.dumps(anterior)}, "
                + f"texto: {json.dumps(texto, ensure_ascii=False)}, "
                + f"audio: require('../assets/narracao/{arquivo.name}')"
                + " },"
            )
        registros.append(f"  {json.dumps(id_ponto)}: [\n" + "\n".join(faixas) + "\n  ],")
    if lote:
        return
    indice = raiz / "services" / "narracoesGeradas.js"
    indice.write_text("// Gerado por scripts/gerar-narracoes.py\nexport const narracoes = {\n"
                      + "\n".join(registros) + "\n};\n", encoding="utf-8")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("catalogo")
    parser.add_argument("modelo")
    parser.add_argument("vozes")
    parser.add_argument("--amostra", action="store_true")
    parser.add_argument("--lote", nargs=2, type=int, metavar=("INICIO", "FIM"))
    args = parser.parse_args()
    gerar(args.catalogo, args.modelo, args.vozes, args.amostra, args.lote)
