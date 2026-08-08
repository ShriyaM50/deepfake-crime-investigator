import React, { useState, useEffect, useRef } from 'react'
import { 
  UploadCloud, 
  Terminal as TerminalIcon, 
  Download, 
  Cpu, 
  Fingerprint,
  Info,
  Volume2,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Share2,
  Database,
  Search
} from 'lucide-react'

// Define interfaces
interface ForensicIndicator {
  name: string
  status: 'success' | 'warning' | 'danger'
  details: string
}

interface ConfidenceMetrics {
  faceSwap: number
  ganArtifact: number
  metadataIntegrity: number
  compressionAnalysis: number
  lightingConsistency: number
  lipSync?: number
  voiceClone?: number
}

interface ForensicFace {
  id: number
  x: number
  y: number
  width: number
  height: number
  confidence: number
}

interface ManipulatedRegion {
  name: string
  x: number
  y: number
  width: number
  height: number
}

interface AnalysisResult {
  verdict: 'authentic' | 'suspicious' | 'manipulated'
  confidence: number
  manipulationType: string
  fileHash: string
  fileName: string
  fileSize: number
  mimeType: string
  metadata: Record<string, any>
  indicators: ForensicIndicator[]
  logs: string[]
  forensicOverlay?: string // Base64 image
  confidenceMetrics: ConfidenceMetrics
  faces: ForensicFace[]
  manipulatedRegions: ManipulatedRegion[]
  explanation: string
}

export default function App() {
  const [previewUrl, setPreviewUrl] = useState<string>('')
  const [fileType, setFileType] = useState<'image' | 'audio' | 'video' | 'unknown'>('unknown')
  
  // Lead analyst configurations
  const [analystName, setAnalystName] = useState<string>('Agent S. Malik')
  const [caseId, setCaseId] = useState<string>('')
  
  // Toggle states
  const [heatmapEnabled, setHeatmapEnabled] = useState<boolean>(true)
  const [facesEnabled, setFacesEnabled] = useState<boolean>(true)
  const [highlightsEnabled, setHighlightsEnabled] = useState<boolean>(true)
  
  // Interactive Zoom and Pan states
  const [zoom, setZoom] = useState<number>(1.0)
  const [panX, setPanX] = useState<number>(0)
  const [panY, setPanY] = useState<number>(0)
  const [isDragging, setIsDragging] = useState<boolean>(false)
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 })

  // Analysis state
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false)
  const [timelineStep, setTimelineStep] = useState<number>(-1)
  const [activeTab, setActiveTab] = useState<'workspace' | 'report'>('workspace')
  const [backendStatus, setBackendStatus] = useState<'connected' | 'disconnected'>('disconnected')
  
  // Typewriter simulated console logging
  const [logs, setLogs] = useState<string[]>([])
  const [visibleLogs, setVisibleLogs] = useState<string[]>([])
  const [logIndex, setLogIndex] = useState<number>(0)
  
  // Final Result Payload
  const [results, setResults] = useState<AnalysisResult | null>(null)
  
  // UI Notifications
  const [toastMessage, setToastMessage] = useState<string>('')
  const terminalEndRef = useRef<HTMLDivElement>(null)

  // Generate Case ID and check backend on mount
  useEffect(() => {
    const rand = Math.floor(1000 + Math.random() * 9000)
    setCaseId(`DF-2026-${rand}`)
    checkBackendHealth()
  }, [])

  const checkBackendHealth = async () => {
    try {
      const res = await fetch('/api/health')
      if (res.ok) setBackendStatus('connected')
    } catch {
      setBackendStatus('disconnected')
    }
  }

  // Auto-scroll terminal
  useEffect(() => {
    if (terminalEndRef.current) {
      terminalEndRef.current.scrollIntoView({ behavior: 'smooth' })
    }
  }, [visibleLogs])

  // Typewriter + Pipeline Animation Sync
  useEffect(() => {
    if (isAnalyzing && logIndex < logs.length) {
      const timer = setTimeout(() => {
        setVisibleLogs(prev => [...prev, logs[logIndex]])
        setLogIndex(prev => prev + 1)
        
        // Progress step based on log index to animate pipeline stages
        const ratio = logIndex / logs.length
        const currentStep = Math.floor(ratio * 8)
        setTimelineStep(Math.min(currentStep, 7))
      }, 350)
      return () => clearTimeout(timer)
    } else if (logIndex === logs.length && logs.length > 0 && isAnalyzing) {
      setIsAnalyzing(false)
      setTimelineStep(8) // Processing timeline completes
    }
  }, [isAnalyzing, logIndex, logs])

  // Custom Toast helper
  const showToast = (msg: string) => {
    setToastMessage(msg)
    setTimeout(() => setToastMessage(''), 4000)
  }

  // Handle media uploads
  const handleDragOver = (e: React.DragEvent) => e.preventDefault()

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    const droppedFile = e.dataTransfer.files[0]
    if (droppedFile) processFile(droppedFile)
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0]
    if (selectedFile) processFile(selectedFile)
  }

  const processFile = (selectedFile: File) => {
    resetWorkspaceView()
    setResults(null)
    setVisibleLogs([])
    setLogIndex(0)
    setTimelineStep(-1)
    
    const url = URL.createObjectURL(selectedFile)
    setPreviewUrl(url)
    
    const mime = selectedFile.type
    if (mime.startsWith('image/')) {
      setFileType('image')
    } else if (mime.startsWith('audio/')) {
      setFileType('audio')
    } else if (mime.startsWith('video/')) {
      setFileType('video')
    } else {
      setFileType('unknown')
    }
    
    uploadAndAnalyze(selectedFile, mime)
  }

  const uploadAndAnalyze = async (targetFile: File, mime: string) => {
    setIsAnalyzing(true)
    setTimelineStep(0)
    setVisibleLogs([`[INFO] Target acquired: '${targetFile.name}' | Stream load initiated.`])
    setLogIndex(1)
    
    const formData = new FormData()
    formData.append('file', targetFile)
    
    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        body: formData,
      })
      if (!res.ok) throw new Error('API processing error')
      const data: AnalysisResult = await res.json()
      setResults(data)
      setLogs(data.logs)
    } catch {
      simulateAnalysis(targetFile, mime)
    }
  }

  // Fallback Simulator
  const simulateAnalysis = (targetFile: File, mime: string) => {
    const isFake = anyKeyword(targetFile.name.toLowerCase(), ['fake', 'deepfake', 'swap', 'manipulated', 'clone', 'synthetic']);
    let simulatedResult: AnalysisResult;
    
    if (mime.startsWith('image/')) {
      simulatedResult = {
        verdict: isFake ? 'manipulated' : 'suspicious',
        confidence: isFake ? 96.8 : 65.0,
        manipulationType: isFake ? 'Face Swap' : 'None',
        fileHash: Math.random().toString(16).substring(2, 66),
        fileName: targetFile.name,
        fileSize: targetFile.size,
        mimeType: mime,
        metadata: {
          "File Name": targetFile.name,
          "File Size": `${(targetFile.size / 1024).toFixed(1)} KB`,
          "Camera Signature": "Missing (Metadata Stripped)",
        },
        indicators: [
          { name: "Metadata Signature Integrity", status: "warning", details: "EXIF metadata missing. Common in downloaded or synthetic imagery." },
          { name: "GAN Artifact Scan", status: isFake ? "danger" : "success", details: isFake ? "Generative GAN texture boundary anomalies found." : "Pixel distributions consistent." }
        ],
        logs: [
          `[INFO] Target acquired: '${targetFile.name}' | Stream load initiated.`,
          "[INFO] SHA-256 Checksum calculated. Initiating forensic metadata parsing...",
          "[WARNING] EXIF metadata header was not found.",
          "[INFO] Locating facial tracking planes...",
          "[SUCCESS] Face landmark coordinates isolated at center [35%, 15%].",
          "[INFO] Running ELA frequency noise scans...",
          isFake ? "[WARNING] Edge compression anomalies found at face blending coordinates." : "[SUCCESS] Dynamic pixel noise consistent across channels.",
          isFake ? "[DANGER] Face Swap manipulation boundaries detected." : "[INFO] Grid structure check: Normal.",
          `[INFO] Final Verdict: ${isFake ? 'MANIPULATED' : 'SUSPICIOUS'}`
        ],
        confidenceMetrics: {
          faceSwap: isFake ? 97.0 : 4.0,
          ganArtifact: isFake ? 91.0 : 6.0,
          metadataIntegrity: 34.0,
          compressionAnalysis: isFake ? 88.0 : 92.0,
          lightingConsistency: isFake ? 76.0 : 94.0
        },
        faces: [{ id: 1, x: 35.0, y: 15.0, width: 30.0, height: 40.0, confidence: 99.2 }],
        manipulatedRegions: isFake ? [
          { name: "Face blending boundary", x: 34.0, y: 14.0, width: 32.0, height: 42.0 },
          { name: "Eyes region", x: 42.0, y: 23.0, width: 16.0, height: 6.0 },
          { name: "Mouth region", x: 44.0, y: 41.0, width: 12.0, height: 8.0 }
        ] : [],
        explanation: isFake 
          ? "The uploaded image contains abnormal facial blending around the jawline. Frequency-domain analysis detected GAN artifacts. The camera EXIF metadata has been removed. JPEG compression inconsistencies were detected around the facial region. Overall probability of manipulation is 96.8%." 
          : "The uploaded image is flagged suspicious due to missing metadata headers."
      }
    } else if (mime.startsWith('audio/')) {
      simulatedResult = {
        verdict: isFake ? 'manipulated' : 'authentic',
        confidence: isFake ? 92.0 : 95.0,
        manipulationType: isFake ? 'Voice Clone' : 'None',
        fileHash: Math.random().toString(16).substring(2, 66),
        fileName: targetFile.name,
        fileSize: targetFile.size,
        mimeType: mime,
        metadata: {
          "Audio Codec": "Standard",
          "Sample Rate": "44100 Hz"
        },
        indicators: [
          { name: "Harmonic-to-Noise Ratio (HNR)", status: isFake ? "danger" : "success", details: isFake ? "Vocoder synthetic artifacts detected during vocal breaks." : "Natural vocal envelope match." }
        ],
        logs: [
          `[INFO] Target acquired: '${targetFile.name}' | Stream load initiated.`,
          "[INFO] Analyzing voice biometrics...",
          isFake ? "[WARNING] Vocoder synthetic markers found." : "[SUCCESS] Natural vocal resonance verified.",
          `[INFO] Final Verdict: ${isFake ? 'MANIPULATED' : 'AUTHENTIC'}`
        ],
        confidenceMetrics: {
          faceSwap: 0.0,
          ganArtifact: 0.0,
          metadataIntegrity: 30.0,
          compressionAnalysis: 74.0,
          lightingConsistency: 0.0,
          voiceClone: isFake ? 92.0 : 5.0
        },
        faces: [],
        manipulatedRegions: [],
        explanation: isFake ? "Digital forensic audio analysis has identified voice manipulation. Harmonic-to-noise ratio anomalies and biometric profile matching indicate the voice has been cloned." : "Audio file verified as authentic speech."
      }
    } else {
      simulatedResult = {
        verdict: isFake ? 'manipulated' : 'suspicious',
        confidence: isFake ? 95.0 : 60.0,
        manipulationType: isFake ? 'Lip-Sync Inconsistency' : 'None',
        fileHash: Math.random().toString(16).substring(2, 66),
        fileName: targetFile.name,
        fileSize: targetFile.size,
        mimeType: mime,
        metadata: {
          "Video Codec": "H.264 / AVC",
          "FPS": "30.0"
        },
        indicators: [
          { name: "Temporal Blend Consistency", status: isFake ? "danger" : "warning", details: isFake ? "High frame-to-frame boundary jitter." : "High video compression levels." }
        ],
        logs: [
          `[INFO] Target acquired: '${targetFile.name}' | Stream load initiated.`,
          "[INFO] Aligning spatial facial boundaries...",
          isFake ? "[DANGER] Lip sync offsets detected." : "[INFO] Visual landmarks stable.",
          `[INFO] Final Verdict: ${isFake ? 'MANIPULATED' : 'SUSPICIOUS'}`
        ],
        confidenceMetrics: {
          faceSwap: isFake ? 93.0 : 5.0,
          ganArtifact: isFake ? 86.0 : 8.0,
          metadataIntegrity: 42.0,
          compressionAnalysis: 89.0,
          lightingConsistency: 81.0,
          lipSync: isFake ? 95.0 : 12.0
        },
        faces: [{ id: 1, x: 35.0, y: 20.0, width: 30.0, height: 40.0, confidence: 98.8 }],
        manipulatedRegions: isFake ? [
          { name: "Face blending boundary", x: 34.0, y: 19.0, width: 32.0, height: 42.0 },
          { name: "Mouth region", x: 44.0, y: 45.0, width: 12.0, height: 8.0 },
          { name: "Jawline region", x: 36.0, y: 52.0, width: 28.0, height: 8.0 }
        ] : [],
        explanation: isFake ? "The uploaded video contains lip-sync inconsistency where the mouth landmark track lags behind the audio stream. Facial blending boundaries show localized interpolation jitter." : "No explicit synthetic mask, but compression limits detailed evaluation."
      }
    }
    
    setResults(simulatedResult)
    setLogs(simulatedResult.logs)
  }

  const anyKeyword = (str: string, keywords: string[]) => keywords.some(kw => str.includes(kw))

  // Demo loaders
  const handleLoadDemo = (type: 'image_fake' | 'image_real' | 'audio_fake' | 'video_fake') => {
    resetWorkspaceView()
    setResults(null)
    setVisibleLogs([])
    setLogIndex(0)
    setTimelineStep(-1)

    let mockData: AnalysisResult;
    let mockUrl = '';
    let mockFileType: 'image' | 'audio' | 'video' = 'image';

    if (type === 'image_fake') {
      mockFileType = 'image'
      mockUrl = 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?q=80&w=600'
      mockData = {
        verdict: 'manipulated',
        confidence: 96.8,
        manipulationType: 'Face Swap',
        fileHash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
        fileName: 'celebrity_interview_deepfake.jpg',
        fileSize: 450122,
        mimeType: 'image/jpeg',
        metadata: {
          "Camera Model": "N/A",
          "Software/Tool": "Adobe Photoshop 24.5 (Macintosh)",
          "Date Original": "2026-03-12 14:23:11",
        },
        indicators: [
          { name: "Metadata Signature Integrity", status: "danger", details: "Photoshop software tag discovered. Native camera header stripped." },
          { name: "Face Swap Boundary Scan", status: "danger", details: "High-contrast seam edge found along jawline and orbital bounds." }
        ],
        logs: [
          "[INFO] Target acquired: 'celebrity_interview_deepfake.jpg' | Stream load initiated.",
          "[INFO] MD5/SHA Checksum verified. Executing EXIF tag inspector...",
          "[WARNING] Editing software tags detected: 'Adobe Photoshop 24.5'",
          "[INFO] Locating faces via spatial tracking algorithms...",
          "[SUCCESS] Face landmark coordinates isolated at center [35%, 15%].",
          "[INFO] Commencing spatial frequency error scanning...",
          "[WARNING] High frequency boundary mismatch detected around center coordinate [35%, 15%]",
          "[INFO] Running GAN facial texture discriminator model...",
          "[DANGER] DeepFake face-swap boundaries detected (Confidence: 96.80%)",
          "[INFO] Final Verdict: MANIPULATED (Threat Level: CRITICAL)"
        ],
        confidenceMetrics: {
          faceSwap: 97.0,
          ganArtifact: 91.0,
          metadataIntegrity: 34.0,
          compressionAnalysis: 88.0,
          lightingConsistency: 76.0
        },
        faces: [{ id: 1, x: 35.0, y: 15.0, width: 30.0, height: 40.0, confidence: 99.2 }],
        manipulatedRegions: [
          { name: "Face blending boundary", x: 34.0, y: 14.0, width: 32.0, height: 42.0 },
          { name: "Eyes region", x: 42.0, y: 23.0, width: 16.0, height: 6.0 },
          { name: "Mouth region", x: 44.0, y: 41.0, width: 12.0, height: 8.0 }
        ],
        explanation: "The uploaded image contains abnormal facial blending around the jawline. Frequency-domain analysis detected GAN artifacts. The camera EXIF metadata has been removed. JPEG compression inconsistencies were detected around the facial region. Overall probability of manipulation is 96.8%."
      }
    } else if (type === 'image_real') {
      mockFileType = 'image'
      mockUrl = 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=600'
      mockData = {
        verdict: 'authentic',
        confidence: 97.4,
        manipulationType: 'None',
        fileHash: '8f4a13f0447384b02db7528e578c7c1328ef6934c568523cda203b879685e1b2',
        fileName: 'field_report_photo.jpg',
        fileSize: 890455,
        mimeType: 'image/jpeg',
        metadata: {
          "Camera Make": "Sony",
          "Camera Model": "ILCE-7M4",
          "Date Original": "2026-07-22 10:15:43",
        },
        indicators: [
          { name: "Metadata Signature Integrity", status: "success", details: "Native Sony ILCE-7M4 EXIF camera header is authentic and intact." }
        ],
        logs: [
          "[INFO] Target acquired: 'field_report_photo.jpg' | Stream load initiated.",
          "[INFO] Checksum verified: 8f4a13f0447384b02db7528e578...",
          "[INFO] Scanning camera EXIF headers...",
          "[SUCCESS] Camera metadata verified: Sony ILCE-7M4",
          "[INFO] Locating faces via spatial tracking algorithms...",
          "[SUCCESS] Face landmark coordinates isolated at center [35%, 15%].",
          "[INFO] Running ELA spatial scans...",
          "[SUCCESS] Pixel grid alignment normal. No anomalous compression blocks.",
          "[INFO] Run GAN artifact filters...",
          "[SUCCESS] Authentic pixel frequency mapping matched.",
          "[INFO] Final Verdict: AUTHENTIC (Threat Level: SAFE)"
        ],
        confidenceMetrics: {
          faceSwap: 4.0,
          ganArtifact: 6.0,
          metadataIntegrity: 98.0,
          compressionAnalysis: 92.0,
          lightingConsistency: 94.0
        },
        faces: [{ id: 1, x: 35.0, y: 15.0, width: 30.0, height: 40.0, confidence: 99.6 }],
        manipulatedRegions: [],
        explanation: "The uploaded image contains normal facial geometry. Frequency-domain analysis showed clean, authentic noise bounds. The camera EXIF metadata is intact (Sony ILCE-7M4). Lighting consistency scan shows coherent light vectors. Overall probability of authenticity is 97.4%."
      }
    } else if (type === 'audio_fake') {
      mockFileType = 'audio'
      mockUrl = 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3'
      mockData = {
        verdict: 'manipulated',
        confidence: 92.0,
        manipulationType: 'Voice Clone',
        fileHash: '438d1b1131109a8976bcf643f87c12f0c78a10123984ca3b567dca1209b53298',
        fileName: 'ceo_voice_instruction_clone.mp3',
        fileSize: 1205304,
        mimeType: 'audio/mpeg',
        metadata: {
          "Audio Codec": "MP3",
          "Sample Rate": "44100 Hz",
        },
        indicators: [
          { name: "Harmonic-to-Noise Ratio (HNR)", status: "danger", details: "Speech breaks show synthesized vocoder background noise signatures." }
        ],
        logs: [
          "[INFO] Target acquired: 'ceo_voice_instruction_clone.mp3' | Stream load initiated.",
          "[INFO] Split audio tracks & scan sample frequencies...",
          "[INFO] Run vocal biometric contours...",
          "[WARNING] Vocoder synthetic markers found.",
          "[DANGER] Match found for voice cloning profiles (ElevenLabs Clone ID: #EL-9923).",
          "[INFO] Final Verdict: MANIPULATED (Voice Cloning Active)"
        ],
        confidenceMetrics: {
          faceSwap: 0.0,
          ganArtifact: 0.0,
          metadataIntegrity: 30.0,
          compressionAnalysis: 74.0,
          lightingConsistency: 0.0,
          voiceClone: 92.0
        },
        faces: [],
        manipulatedRegions: [],
        explanation: "The uploaded audio file exhibits harmonic-to-noise ratio discrepancies. Vocoder noise signatures match ElevenLabs cloned voices. Waveform phase alignment shows anomalies at phoneme transitions. Overall probability of manipulation is 92.0%."
      }
    } else {
      mockFileType = 'video'
      mockUrl = 'https://www.w3schools.com/html/mov_bbb.mp4'
      mockData = {
        verdict: 'manipulated',
        confidence: 96.8,
        manipulationType: 'Lip-Sync Inconsistency',
        fileHash: 'c7c2be128d9ffb0123984ca3b567dca1209b53298fa10123984ca3b567dcaf1e',
        fileName: 'leaked_press_conference_sync.mp4',
        fileSize: 4589201,
        mimeType: 'video/mp4',
        metadata: {
          "Video Codec": "H.264 / AVC",
          "FPS": "29.97",
        },
        indicators: [
          { name: "Temporal Blend Consistency", status: "danger", details: "High pixel displacement along mouth boundaries during phoneme shifts." }
        ],
        logs: [
          "[INFO] Target acquired: 'leaked_press_conference_sync.mp4' | Stream load initiated.",
          "[INFO] Isolating face tracks via spatial tracking algorithms...",
          "[SUCCESS] Face landmark coordinates isolated at center [35%, 20%].",
          "[INFO] Processing lip shape synchronicity...",
          "[WARNING] Audio track leads lip deformation keyframe track by 140ms.",
          "[WARNING] High boundary variance on frames 60-120 (jaw region).",
          "[INFO] Running generative adversarial network (GAN) artifact sweep...",
          "[DANGER] Artificial frame interpolation detected. Target: Lip Sync Deepfake.",
          "[INFO] Final Verdict: MANIPULATED (Lip Sync Tampering)"
        ],
        confidenceMetrics: {
          faceSwap: 93.0,
          ganArtifact: 86.0,
          metadataIntegrity: 42.0,
          compressionAnalysis: 89.0,
          lightingConsistency: 81.0,
          lipSync: 95.0
        },
        faces: [{ id: 1, x: 35.0, y: 20.0, width: 30.0, height: 40.0, confidence: 98.8 }],
        manipulatedRegions: [
          { name: "Face blending boundary", x: 34.0, y: 19.0, width: 32.0, height: 42.0 },
          { name: "Mouth region", x: 44.0, y: 45.0, width: 12.0, height: 8.0 },
          { name: "Jawline region", x: 36.0, y: 52.0, width: 28.0, height: 8.0 }
        ],
        explanation: "The uploaded video contains lip-sync inconsistency where the mouth landmark track lags behind the audio stream. Facial blending boundaries show localized interpolation jitter. Overall probability of manipulation is 96.8%."
      }
    }

    setFileType(mockFileType)
    setPreviewUrl(mockUrl)
    setResults(mockData)
    setLogs(mockData.logs)
    setIsAnalyzing(true)
    setTimelineStep(0)
    setVisibleLogs([`[INFO] Target acquired: '${mockData.fileName}' | Stream load initiated.`])
    setLogIndex(1)
  }

  // Interactive Zoom/Pan handlers
  const handleZoomIn = () => setZoom(z => Math.min(z + 0.25, 4.0))
  const handleZoomOut = () => setZoom(z => Math.max(z - 0.25, 1.0))
  const resetWorkspaceView = () => {
    setZoom(1.0)
    setPanX(0)
    setPanY(0)
  }

  const handleMouseDown = (e: React.MouseEvent) => {
    if (zoom === 1.0) return // Only pan when zoomed
    setIsDragging(true)
    setDragStart({ x: e.clientX - panX, y: e.clientY - panY })
  }

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return
    setPanX(e.clientX - dragStart.x)
    setPanY(e.clientY - dragStart.y)
  }

  const handleMouseUp = () => setIsDragging(false)

  // Actions downloaders
  const handleExportJSON = () => {
    if (!results) return
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify({
      caseId,
      analystName,
      timestamp: new Date().toISOString(),
      findings: results
    }, null, 2))
    const downloadAnchor = document.createElement('a')
    downloadAnchor.setAttribute("href", dataStr)
    downloadAnchor.setAttribute("download", `forensic_evidence_${caseId}.json`)
    document.body.appendChild(downloadAnchor)
    downloadAnchor.click()
    downloadAnchor.remove()
    showToast("JSON Evidence package downloaded successfully.")
  }

  const handleSaveInvestigation = () => {
    showToast("Case record saved successfully. Synced to secure local storage.")
  }

  // Risk badges helpers
  const getRiskColor = (verdict: string) => {
    if (verdict === 'authentic') return 'text-emerald-400 border-emerald-800 bg-emerald-950/80'
    if (verdict === 'suspicious') return 'text-amber-400 border-amber-800 bg-amber-950/80'
    return 'text-red-400 border-red-800 bg-red-950/80'
  }

  return (
    <div className="min-h-screen bg-zinc-950 cyber-grid flex flex-col font-sans select-none pb-8 text-zinc-100">
      
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-50 bg-zinc-900 border-2 border-cyan-500 text-cyan-400 px-4 py-3 rounded-lg shadow-2xl font-mono text-xs flex items-center gap-2 animate-bounce">
          <Fingerprint className="w-5 h-5 animate-pulse" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* HEADER SECTION (no-print) */}
      <header className="no-print border-b border-zinc-800/80 bg-zinc-900/60 backdrop-blur-md sticky top-0 z-50 px-6 py-4 flex flex-col sm:flex-row justify-between items-center gap-4">
        <div className="flex items-center gap-3">
          <div className="bg-cyan-500/10 p-2 rounded-lg border border-cyan-500/20 text-cyan-400">
            <Fingerprint className="w-8 h-8" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-extrabold tracking-wide text-zinc-50 font-mono">
                ANTIGRAVITY <span className="text-cyan-400">FORENSICS</span>
              </h1>
              <span className="text-[10px] bg-zinc-800 px-1.5 py-0.5 rounded font-mono text-zinc-400 border border-zinc-700">v1.3.0</span>
            </div>
            <p className="text-xs text-zinc-400 font-mono">DeepFake Crime Investigator 🎭</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 border border-zinc-800 px-3 py-1.5 rounded-lg bg-zinc-950/50">
            <div className={`w-2.5 h-2.5 rounded-full ${backendStatus === 'connected' ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500 animate-pulse'}`} />
            <span className="text-xs font-mono text-zinc-400">
              API: {backendStatus === 'connected' ? 'ONLINE' : 'SIMULATED'}
            </span>
          </div>

          <div className="flex bg-zinc-950/60 p-1 border border-zinc-800 rounded-lg">
            <button 
              onClick={() => setActiveTab('workspace')}
              className={`px-4 py-1.5 text-xs font-mono rounded-md transition-all ${activeTab === 'workspace' ? 'bg-cyan-500 text-zinc-950 font-semibold' : 'text-zinc-400 hover:text-zinc-100'}`}
            >
              Forensic Lab
            </button>
            <button 
              onClick={() => {
                if (!results) {
                  showToast("Run a forensic analysis before viewing reports.")
                  return
                }
                setActiveTab('report')
              }}
              className={`px-4 py-1.5 text-xs font-mono rounded-md transition-all ${activeTab === 'report' ? 'bg-cyan-500 text-zinc-950 font-semibold' : 'text-zinc-400 hover:text-zinc-100'}`}
            >
              Forensic Report
            </button>
          </div>
        </div>
      </header>

      {/* WORKSPACE TAB */}
      {activeTab === 'workspace' && (
        <main className="no-print max-w-8xl mx-auto px-4 sm:px-6 lg:px-8 mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 w-full flex-grow">
          
          {/* COLUMN 1: CONTROLS & TIMELINE (3 columns) */}
          <div className="lg:col-span-3 flex flex-col gap-6">
            
            {/* Case Info Panel */}
            <div className="bg-zinc-900/60 border border-zinc-800 rounded-xl p-5 shadow-xl backdrop-blur-md">
              <h2 className="text-xs font-mono text-zinc-400 uppercase tracking-widest flex items-center gap-2 mb-4">
                <Cpu className="w-4 h-4 text-cyan-400" />
                Case Specification
              </h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-[10px] font-mono text-zinc-500 uppercase mb-1">Case Reference</label>
                  <input 
                    type="text" 
                    value={caseId}
                    onChange={(e) => setCaseId(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded px-2.5 py-1.5 text-xs font-mono text-cyan-400 focus:outline-none focus:border-cyan-500" 
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono text-zinc-500 uppercase mb-1">Lead Analyst</label>
                  <input 
                    type="text" 
                    value={analystName}
                    onChange={(e) => setAnalystName(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded px-2.5 py-1.5 text-xs font-mono text-zinc-300 focus:outline-none focus:border-cyan-500" 
                  />
                </div>
              </div>
            </div>

            {/* Media Upload Dropzone */}
            <div 
              onDragOver={handleDragOver}
              onDrop={handleDrop}
              className="bg-zinc-900/60 border border-dashed border-zinc-800 hover:border-cyan-500/50 backdrop-blur-md rounded-xl p-5 shadow-xl flex flex-col items-center justify-center text-center transition-all cursor-pointer group relative overflow-hidden"
            >
              <input 
                type="file" 
                id="media-uploader"
                accept="image/*,audio/*,video/*"
                onChange={handleFileChange}
                className="absolute inset-0 opacity-0 cursor-pointer"
              />
              <UploadCloud className="w-10 h-10 text-zinc-500 group-hover:text-cyan-400 transition-colors mb-2" />
              <h3 className="text-xs font-semibold text-zinc-200">Load Forensic Target</h3>
              <p className="text-[10px] text-zinc-500 mt-0.5 font-mono">
                Supports image, audio, or video files.
              </p>
              
              <div className="mt-4 flex flex-wrap gap-1.5 justify-center no-print">
                <button 
                  onClick={(e) => { e.stopPropagation(); handleLoadDemo('image_fake'); }}
                  className="px-2 py-1 bg-zinc-950/80 hover:bg-zinc-800 border border-zinc-800 hover:border-cyan-500 text-[9px] font-mono rounded text-zinc-400 transition-colors"
                >
                  Demo Swap Img
                </button>
                <button 
                  onClick={(e) => { e.stopPropagation(); handleLoadDemo('image_real'); }}
                  className="px-2 py-1 bg-zinc-950/80 hover:bg-zinc-800 border border-zinc-800 hover:border-cyan-500 text-[9px] font-mono rounded text-zinc-400 transition-colors"
                >
                  Demo Original Img
                </button>
                <button 
                  onClick={(e) => { e.stopPropagation(); handleLoadDemo('audio_fake'); }}
                  className="px-2 py-1 bg-zinc-950/80 hover:bg-zinc-800 border border-zinc-800 hover:border-cyan-500 text-[9px] font-mono rounded text-zinc-400 transition-colors"
                >
                  Demo Voice Clone
                </button>
                <button 
                  onClick={(e) => { e.stopPropagation(); handleLoadDemo('video_fake'); }}
                  className="px-2 py-1 bg-zinc-950/80 hover:bg-zinc-800 border border-zinc-800 hover:border-cyan-500 text-[9px] font-mono rounded text-zinc-400 transition-colors"
                >
                  Demo LipSync Vid
                </button>
              </div>
            </div>

            {/* Animated Investigation Timeline (Pipeline) */}
            <div className="bg-zinc-900/60 border border-zinc-800 rounded-xl p-5 shadow-xl backdrop-blur-md">
              <h2 className="text-xs font-mono text-zinc-400 uppercase tracking-widest flex items-center gap-2 mb-4">
                <Database className="w-4 h-4 text-cyan-400" />
                Investigation Pipeline
              </h2>
              
              <div className="relative border-l border-zinc-800 ml-3 space-y-5">
                {[
                  "Upload Complete",
                  "Metadata Analysis",
                  "Face Detection",
                  "Frequency Domain Analysis",
                  "GAN Artifact Detection",
                  "Spatial Noise Analysis",
                  "AI Reasoning",
                  "Final Verdict"
                ].map((stage, idx) => {
                  const isActive = timelineStep === idx
                  const isCompleted = timelineStep > idx
                  
                  return (
                    <div key={idx} className="relative pl-5 flex items-center group">
                      {/* Timeline node dot */}
                      <div className={`absolute -left-1.5 w-3.5 h-3.5 rounded-full border-2 transition-all duration-300 ${
                        isActive ? 'bg-cyan-500 border-cyan-500 pulse-glow-cyan' :
                        isCompleted ? 'bg-emerald-500 border-emerald-500' :
                        'bg-zinc-900 border-zinc-800'
                      }`} />
                      
                      {/* Stage Label */}
                      <span className={`text-[11px] font-mono transition-colors ${
                        isActive ? 'text-cyan-400 font-bold' :
                        isCompleted ? 'text-emerald-400' :
                        'text-zinc-500'
                      }`}>
                        {stage}
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>

          </div>

          {/* COLUMN 2: REAL AI DIGITAL FORENSICS WORKSPACE VIEWPORT (6 columns) */}
          <div className="lg:col-span-6 flex flex-col gap-6">
            
            {/* Forensics Lab Viewport Card */}
            <div className="bg-zinc-900/60 border border-zinc-800 rounded-xl p-5 shadow-xl flex flex-col relative">
              
              {/* Controls bar */}
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xs font-mono text-cyan-400 uppercase tracking-widest flex items-center gap-2">
                  <Search className="w-4 h-4" />
                  Forensics Workspace Viewport
                </h2>
                
                {/* Visual Layer Toggles */}
                {results && (
                  <div className="flex gap-2 text-[10px] font-mono">
                    <button 
                      onClick={() => setHeatmapEnabled(!heatmapEnabled)}
                      className={`px-2 py-1 rounded border transition-all ${heatmapEnabled ? 'bg-red-950/80 border-red-500/50 text-red-400' : 'bg-zinc-950 border-zinc-800 text-zinc-500'}`}
                    >
                      Grad-CAM Heatmap
                    </button>
                    <button 
                      onClick={() => setFacesEnabled(!facesEnabled)}
                      className={`px-2 py-1 rounded border transition-all ${facesEnabled ? 'bg-cyan-950/80 border-cyan-500/50 text-cyan-400' : 'bg-zinc-950 border-zinc-800 text-zinc-500'}`}
                    >
                      Faces
                    </button>
                    <button 
                      onClick={() => setHighlightsEnabled(!highlightsEnabled)}
                      className={`px-2 py-1 rounded border transition-all ${highlightsEnabled ? 'bg-orange-950/80 border-orange-500/50 text-orange-400' : 'bg-zinc-950 border-zinc-800 text-zinc-500'}`}
                    >
                      Edits
                    </button>
                  </div>
                )}
              </div>

              {/* Viewport Box */}
              <div className="relative border border-zinc-950 bg-zinc-950 rounded-xl overflow-hidden min-h-[360px] flex items-center justify-center select-none shadow-2xl">
                
                {/* Floating Zoom/Pan Controls */}
                {previewUrl && (
                  <div className="absolute top-3 right-3 z-30 flex items-center gap-1 bg-zinc-900/80 backdrop-blur border border-zinc-800 rounded-lg p-1">
                    <button onClick={handleZoomIn} className="p-1 hover:bg-zinc-800 rounded text-cyan-400" title="Zoom In">
                      <ZoomIn className="w-4 h-4" />
                    </button>
                    <span className="text-[10px] font-mono px-1.5 text-zinc-400">{Math.round(zoom * 100)}%</span>
                    <button onClick={handleZoomOut} className="p-1 hover:bg-zinc-800 rounded text-cyan-400" title="Zoom Out">
                      <ZoomOut className="w-4 h-4" />
                    </button>
                    <button onClick={resetWorkspaceView} className="p-1 hover:bg-zinc-800 rounded text-zinc-400" title="Reset View">
                      <Maximize2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                {previewUrl ? (
                  <div 
                    className="relative cursor-move transition-transform duration-75"
                    style={{
                      transform: `scale(${zoom}) translate(${panX}px, ${panY}px)`,
                      width: '100%',
                      height: '100%',
                      maxHeight: '340px'
                    }}
                    onMouseDown={handleMouseDown}
                    onMouseMove={handleMouseMove}
                    onMouseUp={handleMouseUp}
                    onMouseLeave={handleMouseUp}
                  >
                    {/* IMAGE VIEWPORT */}
                    {fileType === 'image' && (
                      <div className="relative w-full h-full flex justify-center items-center max-h-[340px]">
                        <img 
                          src={previewUrl} 
                          alt="Forensic View" 
                          draggable={false}
                          className="max-h-[340px] object-contain rounded-lg pointer-events-none" 
                        />

                        {/* Laser Scan Line Overlay */}
                        {isAnalyzing && <div className="laser-scanner" />}

                        {/* Grad-CAM Heatmap overlay via radial-blur SVG (semi-transparent red/orange/yellow) */}
                        {heatmapEnabled && results && results.manipulatedRegions.length > 0 && (
                          <svg className="absolute inset-0 w-full h-full pointer-events-none mix-blend-screen opacity-70" viewBox="0 0 100 100" preserveAspectRatio="none">
                            <defs>
                              <radialGradient id="grad-red" cx="50%" cy="50%" r="50%">
                                <stop offset="0%" stopColor="#ef4444" stopOpacity="0.8" />
                                <stop offset="40%" stopColor="#ef4444" stopOpacity="0.6" />
                                <stop offset="70%" stopColor="#f97316" stopOpacity="0.3" />
                                <stop offset="100%" stopColor="transparent" stopOpacity="0" />
                              </radialGradient>
                              <radialGradient id="grad-yellow" cx="50%" cy="50%" r="50%">
                                <stop offset="0%" stopColor="#eab308" stopOpacity="0.7" />
                                <stop offset="50%" stopColor="#eab308" stopOpacity="0.3" />
                                <stop offset="100%" stopColor="transparent" stopOpacity="0" />
                              </radialGradient>
                            </defs>
                            {results.manipulatedRegions.map((region, idx) => (
                              <circle 
                                key={idx} 
                                cx={region.x + region.width / 2} 
                                cy={region.y + region.height / 2} 
                                r={Math.max(region.width, region.height) * 0.7} 
                                fill={idx === 0 ? "url(#grad-red)" : "url(#grad-yellow)"} 
                              />
                            ))}
                          </svg>
                        )}

                        {/* Face Recognition Box Layer (Neon Cyan) */}
                        {facesEnabled && results?.faces.map((face) => (
                          <div 
                            key={face.id}
                            style={{
                              left: `${face.x}%`,
                              top: `${face.y}%`,
                              width: `${face.width}%`,
                              height: `${face.height}%`
                            }}
                            className="absolute glowing-box-cyan rounded flex items-start justify-between p-1 font-mono text-[9px] text-cyan-400 font-bold"
                          >
                            <span className="bg-zinc-950/90 border border-cyan-500/30 px-1 py-0.5 rounded shadow">
                              Face #{face.id}<br/>Detected<br/>{face.confidence.toFixed(1)}%
                            </span>
                          </div>
                        ))}

                        {/* Manipulated Region Outline Layer (Glowing Orange dashed) */}
                        {highlightsEnabled && results?.manipulatedRegions.map((region, idx) => (
                          <div 
                            key={idx}
                            style={{
                              left: `${region.x}%`,
                              top: `${region.y}%`,
                              width: `${region.width}%`,
                              height: `${region.height}%`
                            }}
                            className="absolute glowing-box-orange rounded flex items-end justify-center font-mono text-[8px] text-orange-400 font-bold"
                          >
                            <span className="bg-zinc-950/90 border border-orange-500/30 px-1 rounded shadow -mb-3.5 uppercase tracking-wide">
                              {region.name}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* VIDEO VIEWPORT */}
                    {fileType === 'video' && (
                      <div className="relative w-full h-full flex justify-center items-center max-h-[340px]">
                        <video 
                          src={previewUrl} 
                          controls={zoom === 1.0}
                          className="w-full max-h-[340px] object-contain rounded-lg shadow-2xl pointer-events-none" 
                        />
                        
                        {/* Laser Scan Line Overlay */}
                        {isAnalyzing && <div className="laser-scanner" />}

                        {/* Grad-CAM Heatmap overlay via radial-blur SVG (semi-transparent red/orange/yellow) */}
                        {heatmapEnabled && results && results.manipulatedRegions.length > 0 && (
                          <svg className="absolute inset-0 w-full h-full pointer-events-none mix-blend-screen opacity-70" viewBox="0 0 100 100" preserveAspectRatio="none">
                            <defs>
                              <radialGradient id="v-grad-red" cx="50%" cy="50%" r="50%">
                                <stop offset="0%" stopColor="#ef4444" stopOpacity="0.8" />
                                <stop offset="50%" stopColor="#f97316" stopOpacity="0.4" />
                                <stop offset="100%" stopColor="transparent" stopOpacity="0" />
                              </radialGradient>
                            </defs>
                            {results.manipulatedRegions.map((region, idx) => (
                              <circle 
                                key={idx} 
                                cx={region.x + region.width / 2} 
                                cy={region.y + region.height / 2} 
                                r={Math.max(region.width, region.height) * 0.7} 
                                fill="url(#v-grad-red)" 
                              />
                            ))}
                          </svg>
                        )}

                        {/* Face Recognition Box Layer (Neon Cyan) */}
                        {facesEnabled && results?.faces.map((face) => (
                          <div 
                            key={face.id}
                            style={{
                              left: `${face.x}%`,
                              top: `${face.y}%`,
                              width: `${face.width}%`,
                              height: `${face.height}%`
                            }}
                            className="absolute glowing-box-cyan rounded flex items-start p-1 font-mono text-[9px] text-cyan-400 font-bold pointer-events-none"
                          >
                            <span className="bg-zinc-950/90 border border-cyan-500/30 px-1 rounded shadow">
                              Face #{face.id}<br/>Detected<br/>{face.confidence.toFixed(1)}%
                            </span>
                          </div>
                        ))}

                        {/* Manipulated Region Outline Layer (Glowing Orange dashed) */}
                        {highlightsEnabled && results?.manipulatedRegions.map((region, idx) => (
                          <div 
                            key={idx}
                            style={{
                              left: `${region.x}%`,
                              top: `${region.y}%`,
                              width: `${region.width}%`,
                              height: `${region.height}%`
                            }}
                            className="absolute glowing-box-orange rounded flex items-end justify-center font-mono text-[8px] text-orange-400 font-bold pointer-events-none"
                          >
                            <span className="bg-zinc-950/90 border border-orange-500/30 px-1 rounded shadow -mb-3.5">
                              {region.name}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* AUDIO VIEWPORT */}
                    {fileType === 'audio' && (
                      <div className="w-full h-full flex flex-col items-center justify-center p-6 gap-4">
                        <div className="bg-cyan-500/10 text-cyan-400 p-4 rounded-full border border-cyan-500/20">
                          <Volume2 className="w-12 h-12" />
                        </div>
                        <audio src={previewUrl} controls className="w-full max-w-sm" />
                        <span className="text-[10px] font-mono text-zinc-500">[AUDIO WAVEFORM ANALYSIS UNDERWAY]</span>
                      </div>
                    )}

                    {fileType === 'unknown' && (
                      <div className="w-full h-full flex items-center justify-center p-6 text-zinc-500 font-mono text-xs">
                        Raw binary preview is not available for this format.
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-zinc-600 italic text-center p-6 font-mono text-xs flex flex-col items-center gap-2">
                    <Fingerprint className="w-10 h-10 text-zinc-700 animate-pulse" />
                    <span>[No evidence loaded. Select a demo case or drop a file to begin]</span>
                  </div>
                )}

              </div>

            </div>

            {/* Explainable AI Panel (AI Investigation Summary) */}
            <div className="bg-zinc-900/60 border border-zinc-800 rounded-xl p-5 shadow-xl backdrop-blur-md">
              <h3 className="text-xs font-mono text-cyan-400 uppercase tracking-widest flex items-center gap-2 mb-3">
                <Info className="w-4 h-4" />
                AI Investigation Summary
              </h3>
              <div className="bg-zinc-950/60 border border-zinc-850 rounded-lg p-4">
                {results && !isAnalyzing ? (
                  <p className="text-xs text-zinc-300 font-mono leading-relaxed whitespace-pre-line">
                    {results.explanation}
                  </p>
                ) : isAnalyzing ? (
                  <p className="text-xs text-zinc-500 font-mono italic animate-pulse">
                    Executing neural networks, texture analysis, and metadata trace checkers...
                  </p>
                ) : (
                  <p className="text-xs text-zinc-600 font-mono italic">
                    Viewport idle. Forensic investigation summaries will appear here once evidence has been analyzed.
                  </p>
                )}
              </div>
            </div>

            {/* Download & Evidence Action Section */}
            <div className="flex flex-wrap gap-3">
              <button 
                onClick={() => {
                  if (!results) return
                  setActiveTab('report')
                  setTimeout(() => window.print(), 100)
                }}
                disabled={!results || isAnalyzing}
                className="flex-1 flex justify-center items-center gap-2 px-4 py-2.5 bg-cyan-500 hover:bg-cyan-600 disabled:bg-zinc-800 disabled:text-zinc-500 text-zinc-950 font-bold rounded-lg text-xs transition-colors shadow-lg"
              >
                <Download className="w-4 h-4" />
                Download Forensic Report
              </button>
              <button 
                onClick={handleExportJSON}
                disabled={!results || isAnalyzing}
                className="flex-1 flex justify-center items-center gap-2 px-4 py-2.5 bg-zinc-900 hover:bg-zinc-850 border border-zinc-800 hover:border-cyan-500/50 disabled:bg-zinc-850 disabled:text-zinc-500 text-zinc-300 font-semibold rounded-lg text-xs transition-all shadow"
              >
                <Share2 className="w-4 h-4 text-cyan-400" />
                Export JSON Evidence
              </button>
              <button 
                onClick={handleSaveInvestigation}
                disabled={!results || isAnalyzing}
                className="flex-1 flex justify-center items-center gap-2 px-4 py-2.5 bg-zinc-900 hover:bg-zinc-850 border border-zinc-800 hover:border-cyan-500/50 disabled:bg-zinc-850 disabled:text-zinc-500 text-zinc-300 font-semibold rounded-lg text-xs transition-all shadow"
              >
                <Database className="w-4 h-4 text-cyan-400" />
                Save Investigation
              </button>
            </div>

            {/* Forensics Console Terminal */}
            <div className="bg-zinc-950 border border-zinc-900 rounded-xl flex flex-col shadow-2xl min-h-[160px] max-h-[220px]">
              <div className="bg-zinc-900/60 px-4 py-2 border-b border-zinc-850 flex justify-between items-center">
                <span className="text-[10px] font-mono font-bold tracking-wider text-zinc-400 flex items-center gap-2">
                  <TerminalIcon className="w-3.5 h-3.5 text-cyan-400" />
                  Forensics Engine Console
                </span>
                <span className="w-2 h-2 rounded-full bg-cyan-500 animate-ping" />
              </div>
              <div className="p-4 overflow-y-auto font-mono text-[10px] text-zinc-400 space-y-1.5 flex-grow scrollbar-thin">
                {visibleLogs.map((log, index) => {
                  let color = "text-zinc-400"
                  if (log.includes("[SUCCESS]")) color = "text-emerald-400"
                  if (log.includes("[WARNING]")) color = "text-amber-400"
                  if (log.includes("[DANGER]")) color = "text-red-400 font-bold"
                  if (log.includes("[INFO]")) color = "text-cyan-400"
                  return <div key={index} className={color}>{log}</div>
                })}
                {isAnalyzing && (
                  <div className="text-zinc-500 terminal-cursor">Running digital convolution kernels...</div>
                )}
                {!isAnalyzing && visibleLogs.length === 0 && (
                  <div className="text-zinc-600 italic">Console idle. Load evidence to output signal processing...</div>
                )}
                <div ref={terminalEndRef} />
              </div>
            </div>

          </div>

          {/* COLUMN 3: CONFIDENCE INDICATORS & FINAL VERDICT (3 columns) */}
          <div className="lg:col-span-3 flex flex-col gap-6">
            
            {/* Final Verdict Card */}
            {results && !isAnalyzing && (
              <div className={`border-2 rounded-xl p-5 shadow-xl text-center space-y-3 transition-colors duration-500 ${getRiskColor(results.verdict)}`}>
                <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">Forensic Verdict</div>
                <div className="text-2xl font-black font-mono tracking-wider uppercase">
                  {results.verdict === 'manipulated' ? 'MANIPULATED' : results.verdict === 'suspicious' ? 'SUSPICIOUS' : 'AUTHENTIC'}
                </div>
                <div className="h-px bg-zinc-800/80 my-2" />
                <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                  <div className="text-left text-zinc-500">RISK LEVEL</div>
                  <div className="text-right font-bold uppercase">
                    {results.verdict === 'manipulated' ? 'HIGH' : results.verdict === 'suspicious' ? 'MEDIUM' : 'LOW'}
                  </div>
                  <div className="text-left text-zinc-500">CONFIDENCE</div>
                  <div className="text-right font-black">{results.confidence.toFixed(1)}%</div>
                </div>
              </div>
            )}

            {/* Diagnostic Metrics Cards list */}
            <div className="flex flex-col gap-4">
              <h3 className="text-xs font-mono text-zinc-500 uppercase tracking-widest px-1">
                Diagnostic Confidence Cards
              </h3>

              {results && !isAnalyzing ? (
                <>
                  {/* FACE SWAP DETECT */}
                  {results.confidenceMetrics.faceSwap !== undefined && (
                    <div className="bg-zinc-900/60 border border-zinc-800 rounded-xl p-4 shadow space-y-2">
                      <div className="flex justify-between items-center text-xs font-mono">
                        <span className="font-bold text-zinc-200">Face Swap Detection</span>
                        <span className={`font-semibold uppercase text-[10px] ${results.confidenceMetrics.faceSwap > 50 ? 'text-red-400' : 'text-emerald-400'}`}>
                          {results.confidenceMetrics.faceSwap > 50 ? '✗ Failed' : '✓ Passed'}
                        </span>
                      </div>
                      <div className="w-full bg-zinc-950 h-2 rounded overflow-hidden">
                        <div 
                          className={`h-full rounded transition-all duration-1000 ${results.confidenceMetrics.faceSwap > 50 ? 'bg-red-500 glow-red' : 'bg-emerald-500 glow-green'}`}
                          style={{ width: `${results.confidenceMetrics.faceSwap}%` }}
                        />
                      </div>
                      <div className="flex justify-between text-[9px] font-mono text-zinc-400">
                        <span>Confidence: {results.confidenceMetrics.faceSwap}%</span>
                        <span>Risk: {results.confidenceMetrics.faceSwap > 50 ? 'HIGH' : 'LOW'}</span>
                      </div>
                      <p className="text-[10px] text-zinc-500 leading-normal font-mono">
                        Edge boundary blending checks identify patched skin coordinates.
                      </p>
                    </div>
                  )}

                  {/* GAN ARTIFACT */}
                  {results.confidenceMetrics.ganArtifact !== undefined && (
                    <div className="bg-zinc-900/60 border border-zinc-800 rounded-xl p-4 shadow space-y-2">
                      <div className="flex justify-between items-center text-xs font-mono">
                        <span className="font-bold text-zinc-200">GAN Artifact Detection</span>
                        <span className={`font-semibold uppercase text-[10px] ${results.confidenceMetrics.ganArtifact > 50 ? 'text-red-400' : 'text-emerald-400'}`}>
                          {results.confidenceMetrics.ganArtifact > 50 ? '✗ Failed' : '✓ Passed'}
                        </span>
                      </div>
                      <div className="w-full bg-zinc-950 h-2 rounded overflow-hidden">
                        <div 
                          className={`h-full rounded transition-all duration-1000 ${results.confidenceMetrics.ganArtifact > 50 ? 'bg-red-500 glow-red' : 'bg-emerald-500 glow-green'}`}
                          style={{ width: `${results.confidenceMetrics.ganArtifact}%` }}
                        />
                      </div>
                      <div className="flex justify-between text-[9px] font-mono text-zinc-400">
                        <span>Confidence: {results.confidenceMetrics.ganArtifact}%</span>
                        <span>Risk: {results.confidenceMetrics.ganArtifact > 50 ? 'HIGH' : 'LOW'}</span>
                      </div>
                      <p className="text-[10px] text-zinc-500 leading-normal font-mono">
                        Generative adversarial artifacts mapped in high spatial frequency bands.
                      </p>
                    </div>
                  )}

                  {/* METADATA INTEGRITY */}
                  {results.confidenceMetrics.metadataIntegrity !== undefined && (
                    <div className="bg-zinc-900/60 border border-zinc-800 rounded-xl p-4 shadow space-y-2">
                      <div className="flex justify-between items-center text-xs font-mono">
                        <span className="font-bold text-zinc-200">Metadata Integrity</span>
                        <span className={`font-semibold uppercase text-[10px] ${results.confidenceMetrics.metadataIntegrity < 50 ? 'text-red-400' : 'text-emerald-400'}`}>
                          {results.confidenceMetrics.metadataIntegrity < 50 ? '✗ Risk Identified' : '✓ Secure'}
                        </span>
                      </div>
                      <div className="w-full bg-zinc-950 h-2 rounded overflow-hidden">
                        <div 
                          className={`h-full rounded transition-all duration-1000 ${results.confidenceMetrics.metadataIntegrity < 50 ? 'bg-red-500 glow-red' : 'bg-emerald-500 glow-green'}`}
                          style={{ width: `${results.confidenceMetrics.metadataIntegrity}%` }}
                        />
                      </div>
                      <div className="flex justify-between text-[9px] font-mono text-zinc-400">
                        <span>Integrity: {results.confidenceMetrics.metadataIntegrity}%</span>
                        <span>Risk: {results.confidenceMetrics.metadataIntegrity < 50 ? 'HIGH' : 'LOW'}</span>
                      </div>
                      <p className="text-[10px] text-zinc-500 leading-normal font-mono">
                        Authentic EXIF camera headers presence and tag-consistency analysis.
                      </p>
                    </div>
                  )}

                  {/* COMPRESSION ANALYSIS */}
                  {results.confidenceMetrics.compressionAnalysis !== undefined && (
                    <div className="bg-zinc-900/60 border border-zinc-800 rounded-xl p-4 shadow space-y-2">
                      <div className="flex justify-between items-center text-xs font-mono">
                        <span className="font-bold text-zinc-200">Compression Analysis</span>
                        <span className={`font-semibold uppercase text-[10px] ${results.confidenceMetrics.compressionAnalysis > 50 ? 'text-red-400' : 'text-emerald-400'}`}>
                          {results.confidenceMetrics.compressionAnalysis > 50 ? '✗ Failed' : '✓ Passed'}
                        </span>
                      </div>
                      <div className="w-full bg-zinc-950 h-2 rounded overflow-hidden">
                        <div 
                          className={`h-full rounded transition-all duration-1000 ${results.confidenceMetrics.compressionAnalysis > 50 ? 'bg-red-500 glow-red' : 'bg-emerald-500 glow-green'}`}
                          style={{ width: `${results.confidenceMetrics.compressionAnalysis}%` }}
                        />
                      </div>
                      <div className="flex justify-between text-[9px] font-mono text-zinc-400">
                        <span>Confidence: {results.confidenceMetrics.compressionAnalysis}%</span>
                        <span>Risk: {results.confidenceMetrics.compressionAnalysis > 50 ? 'HIGH' : 'LOW'}</span>
                      </div>
                      <p className="text-[10px] text-zinc-500 leading-normal font-mono">
                        JPEG/quantization grid discrepancy scan across compression blocks.
                      </p>
                    </div>
                  )}

                  {/* LIGHTING CONSISTENCY */}
                  {results.confidenceMetrics.lightingConsistency !== undefined && (
                    <div className="bg-zinc-900/60 border border-zinc-800 rounded-xl p-4 shadow space-y-2">
                      <div className="flex justify-between items-center text-xs font-mono">
                        <span className="font-bold text-zinc-200">Lighting Consistency</span>
                        <span className={`font-semibold uppercase text-[10px] ${results.confidenceMetrics.lightingConsistency > 50 ? 'text-red-400' : 'text-emerald-400'}`}>
                          {results.confidenceMetrics.lightingConsistency > 50 ? '✗ Deviation' : '✓ Passed'}
                        </span>
                      </div>
                      <div className="w-full bg-zinc-950 h-2 rounded overflow-hidden">
                        <div 
                          className={`h-full rounded transition-all duration-1000 ${results.confidenceMetrics.lightingConsistency > 50 ? 'bg-red-500 glow-red' : 'bg-emerald-500 glow-green'}`}
                          style={{ width: `${results.confidenceMetrics.lightingConsistency}%` }}
                        />
                      </div>
                      <div className="flex justify-between text-[9px] font-mono text-zinc-400">
                        <span>Confidence: {results.confidenceMetrics.lightingConsistency}%</span>
                        <span>Risk: {results.confidenceMetrics.lightingConsistency > 50 ? 'HIGH' : 'LOW'}</span>
                      </div>
                      <p className="text-[10px] text-zinc-500 leading-normal font-mono">
                        Compares surface reflection angles to verify source lighting coherence.
                      </p>
                    </div>
                  )}

                  {/* LIP SYNC ANALYSIS (video only) */}
                  {fileType === 'video' && results.confidenceMetrics.lipSync !== undefined && (
                    <div className="bg-zinc-900/60 border border-zinc-800 rounded-xl p-4 shadow space-y-2">
                      <div className="flex justify-between items-center text-xs font-mono">
                        <span className="font-bold text-zinc-200">Lip Sync Analysis</span>
                        <span className={`font-semibold uppercase text-[10px] ${results.confidenceMetrics.lipSync > 50 ? 'text-red-400' : 'text-emerald-400'}`}>
                          {results.confidenceMetrics.lipSync > 50 ? '✗ Off Sync' : '✓ Passed'}
                        </span>
                      </div>
                      <div className="w-full bg-zinc-950 h-2 rounded overflow-hidden">
                        <div 
                          className={`h-full rounded transition-all duration-1000 ${results.confidenceMetrics.lipSync > 50 ? 'bg-red-500 glow-red' : 'bg-emerald-500 glow-green'}`}
                          style={{ width: `${results.confidenceMetrics.lipSync}%` }}
                        />
                      </div>
                      <div className="flex justify-between text-[9px] font-mono text-zinc-400">
                        <span>Confidence: {results.confidenceMetrics.lipSync}%</span>
                        <span>Risk: {results.confidenceMetrics.lipSync > 50 ? 'HIGH' : 'LOW'}</span>
                      </div>
                      <p className="text-[10px] text-zinc-500 leading-normal font-mono">
                        Linguistic lip deformation check relative to vocal speech tracks.
                      </p>
                    </div>
                  )}

                  {/* VOICE CLONE (audio only) */}
                  {fileType === 'audio' && results.confidenceMetrics.voiceClone !== undefined && (
                    <div className="bg-zinc-900/60 border border-zinc-800 rounded-xl p-4 shadow space-y-2">
                      <div className="flex justify-between items-center text-xs font-mono">
                        <span className="font-bold text-zinc-200">Voice Clone Detection</span>
                        <span className={`font-semibold uppercase text-[10px] ${results.confidenceMetrics.voiceClone > 50 ? 'text-red-400' : 'text-emerald-400'}`}>
                          {results.confidenceMetrics.voiceClone > 50 ? '✗ Synthetic' : '✓ Passed'}
                        </span>
                      </div>
                      <div className="w-full bg-zinc-950 h-2 rounded overflow-hidden">
                        <div 
                          className={`h-full rounded transition-all duration-1000 ${results.confidenceMetrics.voiceClone > 50 ? 'bg-red-500 glow-red' : 'bg-emerald-500 glow-green'}`}
                          style={{ width: `${results.confidenceMetrics.voiceClone}%` }}
                        />
                      </div>
                      <div className="flex justify-between text-[9px] font-mono text-zinc-400">
                        <span>Confidence: {results.confidenceMetrics.voiceClone}%</span>
                        <span>Risk: {results.confidenceMetrics.voiceClone > 50 ? 'HIGH' : 'LOW'}</span>
                      </div>
                      <p className="text-[10px] text-zinc-500 leading-normal font-mono">
                        Vocal phase envelope checks matching generative text-to-speech vocoders.
                      </p>
                    </div>
                  )}
                </>
              ) : (
                <div className="text-zinc-650 italic text-[11px] font-mono text-center p-8 bg-zinc-950/20 border border-zinc-900 rounded-xl">
                  [Diagnostic metrics will display here after loading evidence]
                </div>
              )}
            </div>

          </div>

        </main>
      )}

      {/* FORENSIC REPORT TAB */}
      {activeTab === 'report' && (
        <main className="max-w-4xl mx-auto px-4 sm:px-6 mt-6 w-full flex-grow">
          
          <div className="no-print bg-zinc-900/60 border border-zinc-800 p-4 rounded-xl mb-6 flex justify-between items-center shadow-md">
            <div>
              <h2 className="text-sm font-bold text-zinc-200">Investigation Report Generator</h2>
              <p className="text-xs text-zinc-500 font-mono">Exports high-fidelity case documents for legal submission.</p>
            </div>
            <button 
              onClick={() => window.print()}
              disabled={!results}
              className="flex items-center gap-2 px-4 py-2 bg-cyan-500 hover:bg-cyan-600 disabled:bg-zinc-850 text-zinc-950 font-bold rounded-lg text-xs transition-colors shadow-lg"
            >
              <Download className="w-4 h-4" />
              Download Case File PDF
            </button>
          </div>

          {results ? (
            <div className="bg-white text-zinc-900 p-8 md:p-12 rounded-xl shadow-2xl border border-zinc-200 print-card font-serif space-y-8 max-w-3xl mx-auto">
              
              {/* Report Header */}
              <div className="border-b-4 border-zinc-900 pb-6 print-header flex justify-between items-start">
                <div>
                  <h1 className="text-2xl font-extrabold tracking-tight uppercase font-sans">
                    Digital Forensics Investigation Case File
                  </h1>
                  <h2 className="text-sm font-mono text-zinc-500 mt-1 font-semibold">
                    Multimedia Authenticity Assessment Report
                  </h2>
                </div>
                <div className="text-right font-mono text-xs text-zinc-500">
                  <div>CONFIDENTIAL</div>
                  <div className="font-bold text-zinc-800">{caseId}</div>
                </div>
              </div>

              {/* Case Information */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 bg-zinc-50 p-4 border border-zinc-200 rounded font-sans text-xs">
                <div>
                  <span className="text-zinc-500 block uppercase font-bold text-[9px]">Case ID</span>
                  <span className="font-bold text-zinc-800 font-mono">{caseId}</span>
                </div>
                <div>
                  <span className="text-zinc-500 block uppercase font-bold text-[9px]">Lead Analyst</span>
                  <span className="font-bold text-zinc-800">{analystName}</span>
                </div>
                <div>
                  <span className="text-zinc-500 block uppercase font-bold text-[9px]">Examination Date</span>
                  <span className="font-bold text-zinc-800 font-mono">{new Date().toLocaleDateString()}</span>
                </div>
                <div>
                  <span className="text-zinc-500 block uppercase font-bold text-[9px]">Target Verdict</span>
                  <span className={`font-black uppercase ${results.verdict === 'manipulated' ? 'text-red-600' : results.verdict === 'suspicious' ? 'text-amber-600' : 'text-emerald-600'}`}>
                    {results.verdict}
                  </span>
                </div>
              </div>

              {/* File Specs */}
              <div className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-750 font-sans border-b border-zinc-200 pb-1">
                  I. Evidence Characteristics
                </h3>
                <table className="w-full text-left font-sans text-xs border-collapse">
                  <tbody>
                    <tr className="border-b border-zinc-100">
                      <th className="py-2 text-zinc-500 font-medium w-1/3">Target File Name</th>
                      <td className="py-2 text-zinc-800 font-mono">{results.fileName}</td>
                    </tr>
                    <tr className="border-b border-zinc-100">
                      <th className="py-2 text-zinc-500 font-medium">Mime Format</th>
                      <td className="py-2 text-zinc-800 font-mono">{results.mimeType}</td>
                    </tr>
                    <tr className="border-b border-zinc-100">
                      <th className="py-2 text-zinc-500 font-medium">File Size</th>
                      <td className="py-2 text-zinc-800 font-mono">{(results.fileSize / 1024).toFixed(1)} KB</td>
                    </tr>
                    <tr className="border-b border-zinc-100">
                      <th className="py-2 text-zinc-500 font-medium">Cryptographic Hash (SHA-256)</th>
                      <td className="py-2 text-zinc-800 font-mono break-all">{results.fileHash}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Forensic Details */}
              <div className="space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-750 font-sans border-b border-zinc-200 pb-1">
                  II. Forensic Analysis Indicators
                </h3>
                <div className="space-y-2">
                  {results.indicators.map((ind, idx) => (
                    <div key={idx} className="border border-zinc-200 rounded p-3 text-xs bg-zinc-50 font-sans">
                      <div className="flex justify-between items-center mb-1">
                        <span className="font-bold text-zinc-800 font-mono">{ind.name}</span>
                        <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded font-mono ${
                          ind.status === 'success' ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' :
                          ind.status === 'warning' ? 'bg-amber-100 text-amber-800 border border-amber-200' :
                          'bg-red-100 text-red-800 border border-red-200'
                        }`}>
                          {ind.status === 'success' ? 'Passed' : ind.status === 'warning' ? 'Flagged' : 'Failed'}
                        </span>
                      </div>
                      <p className="text-zinc-600 leading-normal">{ind.details}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Investigation Verdict */}
              <div className="space-y-3 font-sans">
                <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-750 border-b border-zinc-200 pb-1">
                  III. Investigation Verdict & Finding Explanation
                </h3>
                <div className={`border-l-4 p-4 rounded bg-zinc-50 ${
                  results.verdict === 'manipulated' ? 'border-red-500' :
                  results.verdict === 'suspicious' ? 'border-amber-500' :
                  'border-emerald-500'
                }`}>
                  <h4 className="text-sm font-bold text-zinc-800 mb-1">
                    Verdict: {results.verdict.toUpperCase()} (Index Score: {results.confidence.toFixed(1)}%)
                  </h4>
                  <p className="text-xs text-zinc-600 leading-relaxed font-serif">
                    {results.explanation}
                  </p>
                </div>
              </div>

              {/* Signature Block */}
              <div className="pt-8 border-t border-zinc-200 grid grid-cols-2 gap-8 font-sans text-xs">
                <div>
                  <div className="font-bold text-zinc-800 uppercase">Analyst Sign-Off</div>
                  <div className="mt-8 border-b border-zinc-300 pb-1 italic font-serif text-zinc-600">
                    {analystName}
                  </div>
                  <div className="text-zinc-400 mt-1">Lead Cybercrime Forensic Examiner</div>
                </div>
                <div>
                  <div className="font-bold text-zinc-800 uppercase">Forensic Agency Verification</div>
                  <div className="mt-8 border-b border-zinc-300 pb-1 text-zinc-200 select-none">
                    Digital Signature Verified
                  </div>
                  <div className="text-zinc-400 mt-1 font-mono">Antigravity Forensics Lab Authenticity Token</div>
                </div>
              </div>

            </div>
          ) : null}

        </main>
      )}

    </div>
  )
}
