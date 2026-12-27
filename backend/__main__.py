"""Start the server: `python -m backend`."""

import argparse
import logging

import uvicorn

from backend.app import FRONTEND


def main() -> None:
    parser = argparse.ArgumentParser(prog="python -m backend", description=__doc__)
    parser.add_argument("--port", type=int, default=8000)
    parser.add_argument(
        "--reload", action="store_true", help="restart when the backend code changes"
    )
    options = parser.parse_args()

    logging.basicConfig(level=logging.INFO, format="%(levelname)s: %(message)s")
    logging.getLogger("pdfminer").setLevel(logging.ERROR)
    if not FRONTEND.is_dir():
        print("The interface is not built yet. Run `npm run build` in the frontend folder,")
        print("or start `npm run dev` there and open the address it prints.")
    uvicorn.run(
        "backend.app:create_app",
        factory=True,
        host="127.0.0.1",
        port=options.port,
        reload=options.reload,
        reload_dirs=["backend"] if options.reload else None,
    )


if __name__ == "__main__":
    main()
