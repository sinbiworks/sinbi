class FeatureConstants:
    """피처 작업 파일 업로드 상수."""

    MAX_FILE_BYTES = 10 * 1024 * 1024
    ALLOWED_EXTENSIONS = frozenset({".csv", ".xls", ".xlsx"})
    PREVIEW_ROW_LIMIT = 20
    CSV_ENCODINGS = ("utf-8-sig", "cp949")

    def __init__(self):
        pass
