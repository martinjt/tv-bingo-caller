import { trace, SpanKind, SpanStatusCode } from '@opentelemetry/api';

// Traces are sent only when a collector is configured (OTEL_EXPORTER_OTLP_ENDPOINT,
// OTLP over HTTP, port 4318). Otherwise the API below is a no-op.
let provider;
if (process.env.OTEL_EXPORTER_OTLP_ENDPOINT) {
  const { NodeTracerProvider, BatchSpanProcessor } = await import('@opentelemetry/sdk-trace-node');
  const { OTLPTraceExporter } = await import('@opentelemetry/exporter-trace-otlp-proto');
  const { resourceFromAttributes } = await import('@opentelemetry/resources');
  provider = new NodeTracerProvider({
    resource: resourceFromAttributes({ 'service.name': process.env.OTEL_SERVICE_NAME || 'tv-bingo-caller' }),
    spanProcessors: [new BatchSpanProcessor(new OTLPTraceExporter())],
  });
  provider.register();
}

const tracer = trace.getTracer('tv-bingo-caller');
export const flush = () => provider?.shutdown();

export function span(name, attributes, fn, kind = SpanKind.SERVER) {
  return tracer.startActiveSpan(name, { kind, attributes }, async (s) => {
    try {
      return await fn(s);
    } catch (e) {
      s.recordException(e);
      s.setStatus({ code: SpanStatusCode.ERROR });
      throw e;
    } finally {
      s.end();
    }
  });
}
export { SpanKind };
