# Créditos: audio
Todo el sonido del juego es propio: no hay grabaciones ajenas adentro.

- **Motores, efectos, ambientes y música:** síntesis y composición propias (`public/audio/motor.js`, `tools/audio/efectos.py`, `tools/audio/musica.py`).
- **Voces de radio y relato:** generadas por computadora. Ninguna imita ni copia a una persona real.
  - Timbres inventados desde una descripción con **VoxCPM2** (OpenBMB, Apache-2.0, https://huggingface.co/openbmb/VoxCPM2). Su ficha pide avisar que es audio generado por IA: los créditos del juego deben decirlo.
  - Frases dichas con **ZONOS3-Mini** (Zyphra, Apache-2.0, https://huggingface.co/Zyphra/ZONOS3-Mini).
- **Sólo para medir, no se distribuyen:** transcripción con Parakeet TDT 0.6B v3 (NVIDIA, CC BY 4.0) mediante sherpa-onnx (Apache-2.0); grabación «Via Malsicura, 3, Imola – F1 practice session» (radio aporee, archive.org/details/aporee_64942_75000, dominio público) para calibrar el espectro de los motores.

Texto para la pantalla de créditos: «Voces generadas por computadora con VoxCPM2 y ZONOS3-Mini. No imitan a personas reales. Música y efectos originales.»
