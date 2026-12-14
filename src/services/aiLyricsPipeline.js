const GROQ_TRANSCRIPTION_URL = 'https://api.groq.com/openai/v1/audio/transcriptions';
const GEMINI_ENDPOINT_BASE =
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';

const LANGUAGE_CODE_MAP = {
  English: 'en',
  Hindi: 'hi',
  Punjabi: 'pa',
  Japanese: 'ja',
  Spanish: 'es',
  Auto: undefined,
};

const DEMO_LINES_BY_LANGUAGE = {
  Punjabi: [
    {
      original: 'ਰਾਤਾਂ ਦੀਆਂ ਸੜਕਾਂ ਤੇ ਗੂੰਜੇ ਤੇਰਾ ਨਾਮ',
      hinglish_phonetic: 'Raatan diyan sadkan te goonje tera naam',
      hindi: 'रात की सड़कों पर गूंजता है सिर्फ़ तेरा नाम',
      english: 'Your name echoes along the midnight streets',
    },
    {
      original: 'ਸਿੰਥ ਵਾਲੀ ਬੀਟ ਉੱਤੇ ਦਿਲ ਬੇਲਗਾਮ',
      hinglish_phonetic: 'Synth wali beat utte dil belagaam',
      hindi: 'सिंथ की धुन पर यह दिल बेकाबू हो चला',
      english: 'Over the synth beat, my heart runs wild and free',
    },
    {
      original: 'ਚਮਕਦੇ ਤਾਰਿਆਂ ਤੋਂ ਪਾਰ ਸਾਡੀ ਉਡਾਣ',
      hinglish_phonetic: 'Chamakde taareyan ton paar saadi udaan',
      hindi: 'चमकते सितारों के पार जाती है हमारी उड़ान',
      english: 'Our flight rises far beyond the shimmering stars',
    },
    {
      original: 'ਸੁਣ ਲੈ ਤੂੰ ਸੁਰਾਂ ਵਿੱਚ ਲੁਕੀ ਦਾਸਤਾਨ',
      hinglish_phonetic: 'Sun le tu suraan vich luki daastaan',
      hindi: 'सुन ले तू सुरों में छुपी हुई यह कहानी',
      english: 'Listen to the story hidden inside these melodies',
    },
  ],
  Hindi: [
    {
      original: 'नीली रोशनी में भीगी ये शाम है',
      hinglish_phonetic: 'Neeli roshni mein bheegi ye shaam hai',
      hindi: 'नीली रोशनी में भीगी हुई यह हसीन शाम है',
      english: 'This evening is drenched in electric blue light',
    },
    {
      original: 'धड़कनों के संग चलता हर कलाम है',
      hinglish_phonetic: 'Dhadkanon ke sang chalta har kalaam hai',
      hindi: 'दिल की धड़कनों के साथ हर गीत बहता है',
      english: 'Every lyric flows in step with our heartbeats',
    },
    {
      original: 'ख़्वाबों के शहर में हम आज खो गए',
      hinglish_phonetic: 'Khwaabon ke shehar mein hum aaj kho gaye',
      hindi: 'सपनों के इस शहर में आज हम खो से गए',
      english: 'Tonight we got lost inside a city made of dreams',
    },
    {
      original: 'तेरी आवाज़ से ही सवेरे हो गए',
      hinglish_phonetic: 'Teri aawaaz se hi savere ho gaye',
      hindi: 'तेरी आवाज़ सुनते ही जैसे नया सवेरा हो गया',
      english: 'Just the sound of your voice brings on the sunrise',
    },
  ],
  Japanese: [
    {
      original: '真夜中のネオンが風に揺れている',
      hinglish_phonetic: 'Ma-yo-na-ka no ne-on ga ka-ze ni yu-re-te i-ru',
      hindi: 'आधी रात की नियॉन रोशनी हवा में झिलमिला रही है',
      english: 'Midnight neon lights shimmer softly in the breeze',
    },
    {
      original: 'ヘッドフォン越しに響く君の声',
      hinglish_phonetic: 'Hed-do-fon go-shi ni hi-bi-ku ki-mi no ko-e',
      hindi: 'हेडफ़ोन के पार गूंजती है तुम्हारी मीठी आवाज़',
      english: 'Your voice resonates clearly through my headphones',
    },
    {
      original: '雨上がりの空に星が瞬く',
      hinglish_phonetic: 'A-me-a-ga-ri no so-ra ni ho-shi ga ma-ta-ta-ku',
      hindi: 'बारिश के बाद साफ़ आसमान में सितारे चमक उठे',
      english: 'Stars twinkle across the clear sky after the rain',
    },
    {
      original: '夜明けまでこのリズムを止めないで',
      hinglish_phonetic: 'Yo-a-ke ma-de ko-no ri-zu-mu o to-me-na-i-de',
      hindi: 'सुबह होने तक इस धुन को रुकने मत देना',
      english: 'Do not stop this rhythm until the dawn arrives',
    },
  ],
  Spanish: [
    {
      original: 'Luces de neón brillan en la ciudad',
      hinglish_phonetic: 'Loo-ses de ne-on bree-yan en la syoo-daad',
      hindi: 'शहर की सड़कों पर चमकती हैं नियॉन की किरणें',
      english: 'Neon lights shine bright across the city',
    },
    {
      original: 'Tu voz y el ritmo nos hacen volar',
      hinglish_phonetic: 'Too vos y el reet-mo nos aa-sen vo-laar',
      hindi: 'तुम्हारी आवाज़ और यह धुन हमें आसमान में उड़ाती है',
      english: 'Your voice and the rhythm make us fly',
    },
    {
      original: 'Bajo las estrellas sin mirar atrás',
      hinglish_phonetic: 'Baa-ho las es-tre-yas sin mi-raar a-traas',
      hindi: 'सितारों के नीचे बिना पीछे मुड़े हम बढ़ते हैं',
      english: 'Beneath the stars without ever looking back',
    },
    {
      original: 'Esta melodía nunca morirá',
      hinglish_phonetic: 'Es-ta me-lo-dee-a noon-ka mo-ree-raa',
      hindi: 'यह खूबसूरत धुन कभी ख़त्म नहीं होगी',
      english: 'This melody will live on forever',
    },
  ],
  English: [
    {
      original: 'Midnight frequencies glowing on the studio glass',
      hinglish_phonetic: 'Mid-nait free-kwen-seez glo-ing on da styoo-di-yo glaas',
      hindi: 'स्टूडियो के काँच पर चमकती आधी रात की तरंगें',
      english: 'Midnight frequencies glowing on the studio glass',
    },
    {
      original: 'Every heartbeat locked inside the sub-bass pass',
      hinglish_phonetic: 'Ev-ree haart-beet lokd in-said da sab-beys paas',
      hindi: 'हर धड़कन सब-बेस की इस गूंज में कैद हो गई',
      english: 'Every heartbeat locked inside the sub-bass pass',
    },
    {
      original: 'Turn the vocal faders up and chase the dawn',
      hinglish_phonetic: 'Tarn da vo-kal fey-darz ap end cheys da don',
      hindi: 'वोकल फ़ेडर ऊपर उठाओ और सवेरे का पीछा करो',
      english: 'Turn the vocal faders up and chase the dawn',
    },
    {
      original: 'Even when the night is over, this vibe lives on',
      hinglish_phonetic: 'Ee-van wen da nait iz o-var, dis vaib livz on',
      hindi: 'रात ढल जाने के बाद भी यह एहसास ज़िंदा रहेगा',
      english: 'Even when the night is over, this vibe lives on',
    },
  ],
};

function buildDemoSegments(primaryLanguage, durationSec, title) {
  const bank = DEMO_LINES_BY_LANGUAGE[primaryLanguage] || DEMO_LINES_BY_LANGUAGE.English;
  const safeDuration = Math.max(32, Math.min(240, Number(durationSec) || 48));
  const sliceLen = Number((safeDuration / bank.length).toFixed(1));

  return bank.map((entry, idx) => {
    const start = Number((idx * sliceLen).toFixed(1));
    const end = Number(((idx + 1) * sliceLen).toFixed(1));
    return {
      time: start,
      endTime: end,
      original: entry.original,
      hinglish: entry.hinglish_phonetic,
      hindi: entry.hindi,
      english: entry.english,
      cue: idx === 0 ? `${title || 'Track'} • AI Sync` : undefined,
    };
  });
}

/**
 * Step A: Transcribe uploaded audio file with Groq Whisper API (whisper-large-v3)
 * requesting verbose_json with segment-level timestamps.
 */
export async function transcribeWithGroqWhisper(audioFile, primaryLanguage, groqApiKey) {
  const formData = new FormData();
  formData.append('file', audioFile);
  formData.append('model', 'whisper-large-v3');
  formData.append('response_format', 'verbose_json');
  formData.append('timestamp_granularities[]', 'segment');

  const isoLang = LANGUAGE_CODE_MAP[primaryLanguage];
  if (isoLang) {
    formData.append('language', isoLang);
  }

  const response = await fetch(GROQ_TRANSCRIPTION_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${groqApiKey}`,
    },
    body: formData,
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`Groq Whisper error (${response.status}): ${errText || response.statusText}`);
  }

  const json = await response.json();
  const segments = Array.isArray(json.segments) ? json.segments : [];

  if (!segments.length && typeof json.text === 'string' && json.text.trim()) {
    return [
      {
        start: 0,
        end: Number(json.duration) || 12,
        text: json.text.trim(),
      },
    ];
  }

  return segments
    .map((seg) => ({
      start: Number(Number(seg.start ?? 0).toFixed(2)),
      end: Number(Number(seg.end ?? (Number(seg.start ?? 0) + 4)).toFixed(2)),
      text: String(seg.text ?? '').trim(),
    }))
    .filter((seg) => seg.text.length > 0);
}

/**
 * Step B: Translate & phonetically transliterate extracted segments using Gemini 2.5 Flash
 * with a strict JSON responseSchema preserving exact start/end timestamps.
 */
export async function translateSegmentsWithGemini(segments, primaryLanguage, geminiApiKey) {
  const prompt = [
    `You are an expert multi-lingual music lyric translator and phoneticist.`,
    `Primary song language: ${primaryLanguage}.`,
    `Translate and transliterate every lyric segment below while keeping start and end timestamps IDENTICAL.`,
    `For each segment return:`,
    `- start (exact number from input)`,
    `- end (exact number from input)`,
    `- original (faithful lyric line in the song's native script)`,
    `- hinglish_phonetic (easy-to-sing Romanized/Hinglish phonetic pronunciation guide)`,
    `- hindi (natural Hindi meaning translation in Devanagari script)`,
    `- english (natural English meaning translation)`,
    `Input segments JSON:`,
    JSON.stringify(segments),
  ].join('\n');

  const body = {
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: {
      temperature: 0.2,
      responseMimeType: 'application/json',
      responseSchema: {
        type: 'ARRAY',
        items: {
          type: 'OBJECT',
          properties: {
            start: { type: 'NUMBER' },
            end: { type: 'NUMBER' },
            original: { type: 'STRING' },
            hinglish_phonetic: { type: 'STRING' },
            hindi: { type: 'STRING' },
            english: { type: 'STRING' },
          },
          required: ['start', 'end', 'original', 'hinglish_phonetic', 'hindi', 'english'],
        },
      },
    },
  };

  const response = await fetch(`${GEMINI_ENDPOINT_BASE}?key=${encodeURIComponent(geminiApiKey)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`Gemini API error (${response.status}): ${errText || response.statusText}`);
  }

  const data = await response.json();
  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) {
    throw new Error('Gemini API returned empty content.');
  }

  const parsed = JSON.parse(rawText);
  if (!Array.isArray(parsed)) {
    throw new Error('Gemini API did not return a JSON array.');
  }

  return parsed.map((item, idx) => ({
    time: Number(item.start ?? segments[idx]?.start ?? idx * 6),
    endTime: Number(item.end ?? segments[idx]?.end ?? (idx + 1) * 6),
    original: String(item.original || segments[idx]?.text || ''),
    hinglish: String(item.hinglish_phonetic || item.original || ''),
    hindi: String(item.hindi || item.original || ''),
    english: String(item.english || item.original || ''),
    cue: idx === 0 ? 'AI Synced Intro' : undefined,
  }));
}

/**
 * Runs the two-step Groq Whisper + Gemini 2.5 Flash pipeline with a graceful demo fallback
 * when VITE_GROQ_API_KEY / VITE_GEMINI_API_KEY are not configured.
 */
export async function generateSyncedLyricsPipeline({
  audioFile,
  primaryLanguage = 'English',
  durationHint = 48,
  title = '',
  onProgress,
}) {
  const groqKey = import.meta.env.VITE_GROQ_API_KEY;
  const geminiKey = import.meta.env.VITE_GEMINI_API_KEY;

  if (!groqKey || !geminiKey || !audioFile) {
    onProgress?.({
      stage: 'demo',
      message: !audioFile
        ? 'No audio file selected — generating demo multi-language timeline.'
        : 'API keys not set in .env — running smart multi-language demo generator.',
    });
    await new Promise((r) => setTimeout(r, 750));
    return {
      mode: 'demo',
      reason: !groqKey || !geminiKey ? 'missing_api_keys' : 'no_audio_file',
      lyrics: buildDemoSegments(primaryLanguage, durationHint, title),
    };
  }

  try {
    onProgress?.({
      stage: 'transcribing',
      message: 'Step A: Extracting segment timestamps via Groq Whisper (whisper-large-v3)...',
    });
    const segments = await transcribeWithGroqWhisper(audioFile, primaryLanguage, groqKey);

    onProgress?.({
      stage: 'translating',
      message: `Step B: Translating ${segments.length} segments via Gemini 2.5 Flash...`,
    });
    const translated = await translateSegmentsWithGemini(segments, primaryLanguage, geminiKey);

    onProgress?.({
      stage: 'done',
      message: `Synced ${translated.length} multi-language lines successfully.`,
    });

    return {
      mode: 'live',
      lyrics: translated,
    };
  } catch (error) {
    onProgress?.({
      stage: 'fallback',
      message: `API request failed (${error?.message || 'network error'}) — loaded fallback lyrics for editing.`,
    });
    return {
      mode: 'fallback',
      reason: error?.message || 'api_error',
      lyrics: buildDemoSegments(primaryLanguage, durationHint, title),
    };
  }
}
