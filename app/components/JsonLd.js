// Datos estructurados (schema.org) para buscadores. Es un bloque de datos, no un script ejecutable: la CSP no lo afecta.
export default function JsonLd({ data }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }} />
}
