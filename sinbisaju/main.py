from fastapi import FastAPI

app = FastAPI(title="신비사주 API")


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok"}