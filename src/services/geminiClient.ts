export interface ChatMessageInput {
  role: 'user' | 'model';
  text: string;
}

export interface WebSource {
  title: string;
  uri: string;
}

export interface MapsPlace {
  title: string;
  uri: string;
  reviewSnippets: string[];
}

export interface LegalChatResponse {
  text: string;
  sources: WebSource[];
  model?: string;
}

export interface LegalSearchResponse {
  text: string;
  sources: WebSource[];
}

export interface LegalMapsResponse {
  text: string;
  places: MapsPlace[];
  plaza: string;
}

export type FetchLike = (
  input: RequestInfo | URL,
  init?: RequestInit
) => Promise<Response>;

export async function parseApiJsonResponse<T>(
  response: Response,
  fallbackError: string
): Promise<T> {
  const contentType = response.headers.get('content-type') || '';
  const rawText = await response.text();

  if (contentType.includes('application/json')) {
    let parsed: (T & { error?: string }) | null = null;
    try {
      parsed = JSON.parse(rawText) as T & { error?: string };
    } catch {
      throw new Error(fallbackError);
    }

    if (!response.ok) {
      throw new Error(parsed?.error || fallbackError);
    }
    return parsed;
  }

  if (!response.ok) {
    throw new Error(fallbackError);
  }

  throw new Error(fallbackError);
}

export async function sendLegalChatWithGemini(params: {
  messages: ChatMessageInput[];
  useSearch?: boolean;
  mode?: 'standard' | 'fast';
  fetchImpl?: FetchLike;
}): Promise<LegalChatResponse> {
  const {
    messages,
    useSearch = true,
    mode = 'standard',
    fetchImpl = fetch,
  } = params;

  const cleaned = messages.filter(
    (m) =>
      m &&
      (m.role === 'user' || m.role === 'model') &&
      typeof m.text === 'string' &&
      m.text.trim().length > 0
  );

  if (cleaned.length === 0 || cleaned[cleaned.length - 1].role !== 'user') {
    throw new Error('Escribe una consulta válida antes de enviar.');
  }

  const res = await fetchImpl('/api/gemini/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messages: cleaned,
      useSearch: mode === 'fast' ? false : useSearch,
      mode,
    }),
  });

  const data = await parseApiJsonResponse<LegalChatResponse>(
    res,
    'Error al obtener respuesta del consultor jurídico.'
  );

  return {
    text: data.text || 'Sin respuesta disponible.',
    sources: data.sources ?? [],
    model: data.model,
  };
}

export async function runLegalSearchWithGemini(params: {
  query: string;
  fetchImpl?: FetchLike;
}): Promise<LegalSearchResponse> {
  const { query, fetchImpl = fetch } = params;
  const trimmed = query.trim();
  if (trimmed.length < 3) {
    throw new Error('Consulta de búsqueda inválida.');
  }

  const res = await fetchImpl('/api/gemini/legal-search', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: trimmed }),
  });

  const data = await parseApiJsonResponse<LegalSearchResponse>(
    res,
    'No fue posible consultar Google Search en este momento.'
  );

  return {
    text: data.text || 'No se encontraron referencias públicas actualizadas.',
    sources: data.sources ?? [],
  };
}

export async function searchLegalMapsWithGemini(params: {
  query: string;
  plaza?: 'villahermosa' | 'cancun';
  lat?: number;
  lng?: number;
  fetchImpl?: FetchLike;
}): Promise<LegalMapsResponse> {
  const {
    query,
    plaza = 'villahermosa',
    lat,
    lng,
    fetchImpl = fetch,
  } = params;
  const trimmed = query.trim();
  if (trimmed.length < 3) {
    throw new Error('Indica qué autoridad o tribunal deseas ubicar.');
  }

  const res = await fetchImpl('/api/gemini/maps', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      query: trimmed,
      plaza,
      lat,
      lng,
    }),
  });

  const data = await parseApiJsonResponse<LegalMapsResponse>(
    res,
    'No fue posible consultar Google Maps en este momento.'
  );

  return {
    text: data.text || 'No se encontraron ubicaciones coincidentes.',
    places: data.places ?? [],
    plaza: data.plaza,
  };
}
