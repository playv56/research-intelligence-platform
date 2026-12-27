"""Optional text recognition for scanned pages, with the rapidocr package."""

from functools import cached_property
from importlib.util import find_spec
from statistics import median

from PIL import Image

from backend.pipeline.extract import Line, OcrEngine

MIN_CONFIDENCE = 0.6


class RapidOcr:
    @cached_property
    def _engine(self):
        # Loading the models takes about a second, so it waits for the first scanned page.
        from rapidocr import RapidOCR

        return RapidOCR(params={"Global.log_level": "warning"})

    def read(self, image: Image.Image) -> list[Line]:
        import numpy

        result = self._engine(numpy.asarray(image.convert("RGB")))
        if result.boxes is None:
            return []
        found = [
            (" ".join(text.split()), float(box[:, 1].min()), float(box[:, 1].max()))
            for box, text, score in zip(result.boxes, result.txts, result.scores, strict=True)
            if score >= MIN_CONFIDENCE and text.strip()
        ]
        if not found:
            return []
        # The height of a box depends on its letters. Small differences are not a change of font size.
        body = median(bottom - top for _, top, bottom in found)
        return [
            Line(text, top, bottom, body if 0.7 < (bottom - top) / body < 1.2 else bottom - top)
            for text, top, bottom in found
        ]


def load_ocr() -> OcrEngine | None:
    installed = all(find_spec(name) for name in ("rapidocr", "onnxruntime"))
    return RapidOcr() if installed else None
