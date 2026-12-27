# Research Intelligence Platform

A web app for people who follow many international innovation reports. It keeps the reports in one library, shows a brief for each one, combines them in a national synthesis, and answers questions with a link to the page that each sentence came from. The interface is in English and Arabic.

![Library with eleven report cards, filters and search](docs/screenshots/library.png)

> All data are fictional. The eleven reports, their institutes, the country Velmora and every figure were invented for this project. The app is not a product of any government or organisation.

## Run it

You need Python 3.11 or newer and Node.js 20.19, 22.12 or newer. No account, API key or model download is needed.

macOS and Linux:

```bash
cd frontend
npm ci
npm run build
cd ..
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python -m backend
```

Windows (PowerShell):

```powershell
cd frontend
npm ci
npm run build
cd ..
python -m venv .venv
.venv\Scripts\python -m pip install -r requirements.txt
.venv\Scripts\python -m backend
```

Open http://127.0.0.1:8000. The first start reads the demo reports, which takes a few seconds. Your library is kept in the `data` folder. Delete that folder to start again.

To work on the code, run two processes and open the address that Vite prints:

```bash
python -m backend --reload     # in the project folder, with the Python from .venv
npm run dev                    # in the frontend folder
```

## What it does

- **Dashboard.** Cards for all reports, as a grid or a list, with filters and search. Paste the address of a PDF to read it and add it to the library.
- **Report brief.** Method, ranking, chart, regional comparison and SWOT analysis on one page. A second view shows the same report in six pillars. Export the brief as a PDF through the print dialog, or as JSON.
- **National Synthesis.** A radar chart, four quadrants, a gap matrix and a three-year roadmap across all reports.
- **AI Strategy Copilot.** Answers are sentences from the reports with their sources. If two sources disagree, the answer says so. If the reports do not cover the question, there is no answer. Chats can be pinned, renamed and deleted.
- **Documents.** The PDF files behind the reports, to view or download.
- **Settings.** The gear in the Copilot opens the settings for the language, the link reader and an optional language model. Two more pages have no menu entry: `#sources` and `#analytics`.

| Report brief | Six pillars |
| --- | --- |
| ![Brief with sections and tables](docs/screenshots/brief.png) | ![Six pillars with key figures](docs/screenshots/pillars.png) |

| National Synthesis | Copilot with sources |
| --- | --- |
| ![Headline figures and radar chart](docs/screenshots/synthesis.png) | ![Answer that shows two sources with different figures](docs/screenshots/copilot.png) |

| Documents | On a phone |
| --- | --- |
| ![List of PDF files](docs/screenshots/documents.png) | ![Library on a small screen](docs/screenshots/mobile.png) |

The briefs, the six pillars and the synthesis of the demo reports are fixed text, stored in `frontend/src/data/reports.ts` and the synthesis page. A test checks the key figures against the source text of the PDFs. A report that you add gets a brief that the server extracts from its text, without the six pillars, and it does not change the synthesis.

## How it works

```mermaid
flowchart TB
  ui[React interface] <-->|HTTP| api[FastAPI]
  api -->|PDF or web address| queue[Job queue with one worker]
  queue --> fetch[Download, only for a web address]
  fetch --> pipeline
  subgraph pipeline [Pipeline]
    direction LR
    receive[1 Check] --> extract[2 Text and tables] --> ocr[3 OCR] --> split[4 Split] --> analyse[5 Analyse] --> index[6 Index] --> link[7 Link]
  end
  pipeline --> db[(SQLite)]
  provider[Provider: local rules or a language model] -->|analysis| pipeline
  provider -->|answers| api
  db -->|search and comparison| api
```

**Positions, so citations can be checked.** Extraction builds one text for each page. A passage is a range of that text and never crosses a page or a heading. One page number is therefore enough to cite it, and the tests check that each quote is on the page it names.

**Local rules by default.** Without a language model, summaries and answers consist of sentences copied from the reports. Sentences are scored by section, frequent terms, numbers and words of change. For an answer, a passage must contain at least half of the question's words, where rare words count for more. That threshold is what lets the app refuse a question.

**A model has to prove its quotes.** With a language model, each statement must come with a quote of at least five words. A statement is dropped when its quote is not in the source, and a wrong page number is corrected. If no statement is left or the request fails, the local rules answer and the page says so.

**Narrow rules for agreement and difference.** Two sentences from different reports are compared only if they share at least half of the words of the shorter one. Numbers with the same unit agree when they are within 10 percent. A difference needs a closer match in wording, because unrelated numbers differ by chance. Most sentence pairs get no verdict.

**Early reports get the same links as late ones.** A topic that is new to the library is also looked up in all older reports. A test loads the demo reports in reverse and expects the same topics and pairs.

**One database file.** SQLite holds the pages, the passages, the graph and the full-text index (FTS5 with BM25 ranking). The PDFs are kept beside it. A report is stored in one transaction, so a failure leaves nothing half done.

**Web addresses are treated as unsafe.** The server connects only to public addresses. The check runs on the address that the connection then uses, so a redirect or a changed DNS answer cannot get around it. Ports, redirects, file size and number of files have limits. The time limit covers the whole download, so a server that answers one byte at a time cannot hold up the queue.

The server listens on 127.0.0.1 only and has no sign-in. Do not put it on a public address as it is.

## Use a language model

This is optional. Gemini, Anthropic and OpenAI are supported. The text of new reports, your questions and the passages they match are then sent to that service, which may charge for them.

1. Install the package of your provider in the same environment:

   ```bash
   python -m pip install "google-genai>=1.50,<4"    # or "anthropic>=1,<3" or "openai>=2,<4"
   ```

2. Copy `.env.example` to `.env` in the project folder and fill in three values. Take the model name from your provider's list of models.

   ```
   LLM_PROVIDER=gemini
   LLM_MODEL=name of the model
   GEMINI_API_KEY=your key
   ```

3. Restart the server. The settings page shows which engine is active.

You can also enter these values on the settings page. They then last until the server stops and are not written to a file.

Reports that are already in the library keep the analysis they have. Delete the `data` folder to analyse the demo reports with the model.

Git ignores `.env`. The server reads it once at the start, and no endpoint returns the key. The tests check that the file cannot be downloaded and that the key does not appear in responses or logs.

## Optional packages

- **Scanned pages.** Install `rapidocr` and `onnxruntime`. The recognition models are part of the package.
- **Search by meaning.** Install `fastembed` and set `EMBEDDING_MODEL`, for example to `BAAI/bge-small-en-v1.5`. The model is downloaded on the first start. Its ranking is merged with the word ranking.

`requirements-optional.txt` lists the versions. File size, page limit and other settings are in `backend/config.py`. Each can be set in `.env`.

## Project structure

```
backend/
  api/          Endpoints and response shapes
  pipeline/     Download, extraction, OCR, splitting, topics, claims and the job queue
  providers/    One interface: local rules, or a language model behind three small adapters
  retrieval/    Search, embeddings and the views across reports
  storage/      SQLite tables
  demo/         Sources of the demo reports and the script that builds their PDFs
frontend/
  src/pages/    One file per page
  src/components/  Navigation, cards, the brief and the six-pillar view
  src/data/     Cards and briefs of the demo reports
  src/lib/      API client and text helpers
  public/       Logos of the invented institutes and the flag
tests/          Backend tests
```

After editing a demo report in `backend/demo/sources`, run `python -m backend.demo.build`. If a figure changed, change it in `frontend/src/data/reports.ts` too.

## Tests

```bash
python -m pip install -r requirements-dev.txt
python -m pytest
python -m ruff check .
```

```bash
cd frontend
npm test
npm run lint
```

The backend tests cover extraction, citations, ranking, refusals, comparison, uploads, unsafe addresses and the language model adapters. The three official SDKs run against a local server that answers in each provider's format. No test contacts a real model service.

On Windows, keep the project in a folder with a path of less than 90 characters. One of the test packages has very long file names.

## Limitations

- Text processing is written for English. The Copilot finds no answer to a question in Arabic, and much of the page text stays in English when the interface is in Arabic.
- Pages with two columns are read straight across, which mixes their sentences. PDFs that need a password are refused.
- Local answers match words. A question that uses other words than the report may get no answer.
- Titles, dates, topics, places and organisations are found with patterns, so some are missed and some are wrong.
- Agreement and difference are judged one sentence at a time. Two reports can measure different things in similar words, so read both sources.
- In a large library, each report adds at most 40 shared phrases as topics, and the graph shows the 60 topics and names with the most links.
- Search, comparison and the topic graph are available through the API (`/api/search`, `/api/compare`, `/api/graph`). The interface has no pages for them.
- With a language model, the app checks that each quote is real. It cannot check that the model's sentence follows from the quote.
- There is no time limit on reading one PDF. A very complex file can hold up the queue.
- The language model adapters were tested with simulated replies, and search by meaning with a stand-in model.

## Credits

The flag is from [flag-icons](https://github.com/lipis/flag-icons) (MIT, licence in `frontend/public/sa.LICENSE.txt`). The fonts are IBM Plex Sans and IBM Plex Sans Arabic (SIL Open Font License), installed with npm. The institute logos were drawn for this project.

## License

[MIT](LICENSE)
