import { Card } from '../../../components/common/Card.jsx'
import { PageHeader } from '../../../components/common/PageHeader.jsx'
import { FileText, Download } from 'lucide-react'
import { useUniversity } from '../../../contexts/UniversityContext.jsx'

export function StudentExamMaterials() {
  const { db } = useUniversity()

  const dbMaterials = (db.examMaterials || []).map(m => ({
    id: String(m.id),
    name: m.name,
    subject: m.subject,
    content: m.content,
    uploadedAt: m.uploadedAt ? new Date(m.uploadedAt).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    }).replace(/,/g, '') : 'Recent',
  }));

  const materials = dbMaterials;

  const handleDownload = (fileName, base64Content) => {
    let url;
    if (!base64Content) return
    url = base64Content;

    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <>
      <PageHeader 
        title="Exam Materials" 
        description="Access note packages, model papers, important question banks, and notes shared by your professors."
      />

      <Card>
        <div className="flex flex-col gap-2 border-b border-border pb-4 mb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-serif text-lg font-semibold text-brand">Study Materials & Notes</h2>
            <p className="text-xs text-text-muted">Download notes and resource archives for exam preparation.</p>
          </div>
          <span className="rounded-full bg-brand/10 border border-brand/20 px-3 py-1 text-xs font-bold text-brand">
            {materials.length} Resources Available
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-y border-border bg-surface-muted text-xs uppercase tracking-wide text-brand">
                <th className="px-3 py-3 font-bold">Material Title</th>
                <th className="px-3 py-3 font-bold">Subject</th>
                <th className="px-3 py-3 font-bold">Upload Date</th>
                <th className="px-3 py-3 font-bold text-right">Download</th>
              </tr>
            </thead>
            <tbody>
              {materials.length > 0 ? (
                materials.map((item) => (
                  <tr className="border-b border-border hover:bg-brand-light" key={item.id}>
                    <td className="px-3 py-4">
                      <div className="flex items-center gap-2 font-semibold text-text">
                        <FileText className="h-4 w-4 shrink-0 text-accent" />
                        <span className="truncate max-w-[320px]">{item.name}</span>
                      </div>
                    </td>
                    <td className="px-3 py-4 font-bold text-brand">{item.subject}</td>
                    <td className="px-3 py-4 text-text-muted font-medium">{item.uploadedAt}</td>
                    <td className="px-3 py-4 text-right">
                      <a
                        href="#"
                        onClick={(e) => {
                          e.preventDefault();
                          handleDownload(item.name, item.content);
                        }}
                        className="inline-flex items-center gap-1 text-xs font-bold text-brand hover:text-accent transition hover:underline"
                      >
                        <Download className="h-3.5 w-3.5" />
                        PDF / PNG
                      </a>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="4" className="py-10 text-center text-text-muted font-medium">
                    No materials available at the moment.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  )
}
