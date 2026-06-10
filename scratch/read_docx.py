import os
from docx import Document

def main():
    doc_path = r"M:\Campus_Connect\My schema cc.docx"
    if not os.path.exists(doc_path):
        print(f"File not found: {doc_path}")
        return
    doc = Document(doc_path)
    text = []
    for para in doc.paragraphs:
        if para.text.strip():
            text.append(para.text)
    for table in doc.tables:
        for row in table.rows:
            row_text = [cell.text.strip() for cell in row.cells]
            text.append(" | ".join(row_text))
    
    full_text = "\n".join(text)
    print("--- FULL TEXT ---")
    print(full_text[:4000]) # Print first 4000 characters
    if len(full_text) > 4000:
        print("... TRUNCATED ...")
        print(full_text[4000:8000])

if __name__ == '__main__':
    main()
