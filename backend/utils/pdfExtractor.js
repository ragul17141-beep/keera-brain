
const pdfParse = require('pdf-parse')

const extractPDFText = async (filePath) => {
  try {
    const fs = require('fs')
    const fileBuffer = fs.readFileSync(filePath)

    // Support both older and newer pdf-parse APIs
    if (typeof pdfParse === 'function') {
      const data = await pdfParse(fileBuffer)
      return data.text
    }

    if (pdfParse.PDFParse) {
      const parser = new pdfParse.PDFParse({ data: fileBuffer })
      const result = await parser.getText()
      await parser.destroy()
      return result.text
    }

    throw new Error('Unsupported pdf-parse version')
  } catch (error) {
    console.error('PDF extraction error:', error.message)
    throw error
  }
}

module.exports = extractPDFText
