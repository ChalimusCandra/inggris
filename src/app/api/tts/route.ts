import { spawn } from 'node:child_process';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import type { VoiceRole } from '@/lib/types/toefl';

export const runtime = 'nodejs';

const TtsRequestSchema = z.object({
  text: z.string().trim().min(1).max(1800),
  voiceRole: z.enum(['male_1', 'female_1', 'male_2', 'narrator']).default('narrator'),
  rate: z.number().min(0.5).max(2.0).default(1.0),
});

const MAX_CACHE_ENTRIES = 80;
const wavMemoryCache = new Map<string, Buffer>();

// Fixed PowerShell script reading strictly from environment variables (zero string interpolation)
const WIN_TTS_SCRIPT = `
$ErrorActionPreference = 'Stop'
$text = $env:TTS_TEXT
$role = $env:TTS_VOICE_ROLE
$rate = [double]$env:TTS_RATE
if ([string]::IsNullOrWhiteSpace($text)) { throw 'TTS_TEXT empty' }

try {
  Add-Type -AssemblyName System.Runtime.WindowsRuntime
  $null = [Windows.Media.SpeechSynthesis.SpeechSynthesizer, Windows.Media.SpeechSynthesis, ContentType=WindowsRuntime]
  $synth = New-Object Windows.Media.SpeechSynthesis.SpeechSynthesizer
  $voices = [Windows.Media.SpeechSynthesis.SpeechSynthesizer]::AllVoices | Where-Object { $_.Language -like 'en*' }

  $preferred = switch ($role) {
    'male_1' { @('Microsoft Mark', 'Microsoft David', 'Microsoft George') }
    'female_1' { @('Microsoft Zira', 'Microsoft Hazel', 'Microsoft Susan') }
    'male_2' { @('Microsoft George', 'Microsoft David', 'Microsoft Mark') }
    default { @('Microsoft David', 'Microsoft Hazel', 'Microsoft Mark', 'Microsoft Zira') }
  }

  $chosen = $null
  foreach ($name in $preferred) {
    $chosen = $voices | Where-Object { $_.DisplayName -eq $name } | Select-Object -First 1
    if ($chosen) { break }
  }
  if (-not $chosen) {
    if ($role -eq 'female_1') {
      $chosen = $voices | Where-Object { "$($_.Gender)" -eq 'Female' } | Select-Object -First 1
    } elseif ($role -eq 'male_1' -or $role -eq 'male_2') {
      $chosen = $voices | Where-Object { "$($_.Gender)" -eq 'Male' } | Select-Object -First 1
    }
  }
  if (-not $chosen) {
    $chosen = $voices | Select-Object -First 1
  }
  if ($chosen) {
    $synth.Voice = $chosen
  }

  $synth.Options.SpeakingRate = [Math]::Max(0.5, [Math]::Min(2.0, $rate))
  $asTask = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
    $_.Name -eq 'AsTask' -and
    $_.GetParameters().Count -eq 1 -and
    $_.GetParameters()[0].ParameterType.Name -like 'IAsyncOperation*'
  })[0]
  $op = $synth.SynthesizeTextToStreamAsync($text)
  $stream = $asTask.MakeGenericMethod([Windows.Media.SpeechSynthesis.SpeechSynthesisStream]).Invoke($null, @($op)).GetAwaiter().GetResult()
  $rs = [System.IO.WindowsRuntimeStreamExtensions]::AsStreamForRead($stream)
  $ms = New-Object System.IO.MemoryStream
  $rs.CopyTo($ms)
  $bytes = $ms.ToArray()
  $ms.Dispose()
  $rs.Dispose()
  $stream.Dispose()
  $synth.Dispose()
  [Console]::Out.Write([Convert]::ToBase64String($bytes))
  exit 0
} catch {
  Add-Type -AssemblyName System.Speech
  $s = New-Object System.Speech.Synthesis.SpeechSynthesizer
  $ms = New-Object System.IO.MemoryStream
  $s.SetOutputToWaveStream($ms)
  $s.Rate = [int][Math]::Max(-5, [Math]::Min(5, [Math]::Round(($rate - 1.0) * 6)))
  $s.Speak($text)
  $bytes = $ms.ToArray()
  $s.Dispose()
  $ms.Dispose()
  [Console]::Out.Write([Convert]::ToBase64String($bytes))
}
`.trim();

function synthesizeWindowsWav(
  text: string,
  voiceRole: VoiceRole,
  rate: number,
  timeoutMs = 12000
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const child = spawn(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', WIN_TTS_SCRIPT],
      {
        windowsHide: true,
        stdio: ['ignore', 'pipe', 'pipe'],
        env: {
          ...process.env,
          TTS_TEXT: text,
          TTS_VOICE_ROLE: voiceRole,
          TTS_RATE: rate.toFixed(2),
        },
      }
    );

    const outChunks: Buffer[] = [];
    const errChunks: Buffer[] = [];
    let settled = false;

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      child.kill();
      reject(new Error('TTS synthesis timeout'));
    }, timeoutMs);

    child.stdout.on('data', (chunk: Buffer) => outChunks.push(chunk));
    child.stderr.on('data', (chunk: Buffer) => errChunks.push(chunk));

    child.on('error', (err) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      reject(err);
    });

    child.on('close', (code) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      const b64 = Buffer.concat(outChunks).toString('utf8').trim();
      if (code !== 0 || !b64) {
        const stderr = Buffer.concat(errChunks).toString('utf8').trim();
        reject(new Error(stderr || `PowerShell TTS exited with code ${code}`));
        return;
      }
      resolve(Buffer.from(b64, 'base64'));
    });
  });
}

function setCachedWav(key: string, wav: Buffer) {
  if (wavMemoryCache.has(key)) {
    wavMemoryCache.delete(key);
  } else if (wavMemoryCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = wavMemoryCache.keys().next().value;
    if (oldestKey) wavMemoryCache.delete(oldestKey);
  }
  wavMemoryCache.set(key, wav);
}

export async function POST(request: Request) {
  if (process.platform !== 'win32') {
    return NextResponse.json(
      { error: 'Endpoint TTS server hanya didukung pada host Windows.' },
      { status: 501 }
    );
  }

  try {
    const body = await request.json();
    const parsed = TtsRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Payload TTS tidak valid.', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const cleanText = parsed.data.text.replace(/\s+/g, ' ').trim();
    const rate = Number(parsed.data.rate.toFixed(2));
    const cacheKey = `${parsed.data.voiceRole}::${rate}::${cleanText}`;

    let wavBuffer = wavMemoryCache.get(cacheKey);
    if (!wavBuffer) {
      wavBuffer = await synthesizeWindowsWav(cleanText, parsed.data.voiceRole, rate);
      setCachedWav(cacheKey, wavBuffer);
    }

    return new NextResponse(new Uint8Array(wavBuffer), {
      status: 200,
      headers: {
        'Content-Type': 'audio/wav',
        'Content-Length': String(wavBuffer.byteLength),
        'Cache-Control': 'private, max-age=300',
      },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Gagal mensintesis audio TTS.';
    return NextResponse.json({ error: msg }, { status: 503 });
  }
}
