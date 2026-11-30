import { formatDateBR, getTodayKey } from '@/lib/dateUtils'
import { buildReportCsv, describeReportPeriod, formatReportMoney, reportStatus, reportType, type ReportPeriod, type summarizeReport } from '@/lib/spendingReport'

export async function downloadReportPdf(report: ReturnType<typeof summarizeReport>, period: ReportPeriod) {
  const [{ jsPDF }, { autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')])
  const doc = new jsPDF()
  doc.setFontSize(18)
  doc.text('Relatório financeiro | Meu DinDin', 14, 20)
  doc.setFontSize(10)
  const money = (amount: number) => formatReportMoney(amount).replace(/\s/g, ' ')
  doc.text([
    describeReportPeriod(period),
    `Receitas: ${money(report.income)}`,
    `Despesas: ${money(report.expense)}`,
    `Recebido: ${money(report.receivedIncome)}  |  A receber: ${money(report.pendingIncome)}`,
    `Pago: ${money(report.paidExpense)}  |  A pagar: ${money(report.pendingExpense)}`,
    `Resultado realizado: ${money(report.settledBalance)}  |  Projetado: ${money(report.balance)}`,
  ], 14, 29)

  autoTable(doc, {
    startY: 57,
    head: [['Data', 'Descrição', 'Categoria', 'Tipo', 'Status', 'Valor']],
    body: report.results.map(row => [
      formatDateBR(row.date), row.description, row.category.label, reportType(row), reportStatus(row), money(Number(row.amount)),
    ]),
    headStyles: { fillColor: [26, 91, 72] },
    styles: { fontSize: 9, overflow: 'linebreak' },
    columnStyles: { 5: { halign: 'right' } },
  })
  doc.save(`relatorio_${getTodayKey()}.pdf`)
}

export function downloadReportCsv(rows: ReturnType<typeof summarizeReport>['results']) {
  const blob = new Blob(['\uFEFF', buildReportCsv(rows)], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `extrato_${getTodayKey()}.csv`
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
