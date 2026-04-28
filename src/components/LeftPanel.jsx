import React, { useRef, useState, useEffect } from 'react';
import { UploadCloud, Video, AlertTriangle, Camera } from 'lucide-react';

const LeftPanel = ({ onUpload, incidentData }) => {
  const fileInputRef = useRef(null);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [isAutoMode, setIsAutoMode] = useState(false);
  const [cameraLocation, setCameraLocation] = useState("Unknown");
  const [cameraCoords, setCameraCoords] = useState(null);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
      
      const reader = new FileReader();
      reader.onloadend = () => {
        onUpload(reader.result, file.type, cameraLocation, cameraCoords);
      };
      reader.readAsDataURL(file);
    }
  };

  const toggleAutoMode = async () => {
    if (isAutoMode) {
      // Stop Auto Mode
      setIsAutoMode(false);
      if (videoRef.current && videoRef.current.srcObject) {
        videoRef.current.srcObject.getTracks().forEach(track => track.stop());
        videoRef.current.srcObject = null;
      }
    } else {
      // Start Auto Mode
      setIsAutoMode(true);
      setPreviewUrl(null);

      // Get Geolocation
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(async (position) => {
          const lat = position.coords.latitude;
          const lng = position.coords.longitude;
          setCameraCoords([lat, lng]);
          
          try {
            // Reverse Geocoding to get actual street address
            const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`);
            const data = await res.json();
            if (data && data.display_name) {
              setCameraLocation(data.display_name);
            } else {
              setCameraLocation(`Lat: ${lat.toFixed(4)}, Lng: ${lng.toFixed(4)}`);
            }
          } catch (e) {
            setCameraLocation(`Lat: ${lat.toFixed(4)}, Lng: ${lng.toFixed(4)}`);
          }
        }, (error) => {
          console.warn("Geolocation error:", error);
          setCameraLocation("Bengaluru, India (Simulated Location)");
          setCameraCoords(null);
        });
      } else {
        setCameraLocation("Bengaluru, India (Simulated Location)");
        setCameraCoords(null);
      }

      // Get Webcam
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch (err) {
        console.error("Webcam error:", err);
        setIsAutoMode(false);
      }
    }
  };

  // Effect for taking automated snapshots
  useEffect(() => {
    let intervalId;
    if (isAutoMode) {
      intervalId = setInterval(() => {
        if (videoRef.current && canvasRef.current) {
          const video = videoRef.current;
          const canvas = canvasRef.current;
          
          if (video.videoWidth > 0 && video.videoHeight > 0) {
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            
            const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
            // Send automatically
            onUpload(dataUrl, 'image/jpeg', cameraLocation, cameraCoords);
          }
        }
      }, 20000); // 20 seconds
    }

    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [isAutoMode, cameraLocation, onUpload]);

  // Clean up stream on unmount
  useEffect(() => {
    return () => {
      if (videoRef.current && videoRef.current.srcObject) {
        videoRef.current.srcObject.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  return (
    <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflowY: 'auto' }}>
      <div className="panel-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Video size={20} color="var(--accent-blue)" />
          Multimodal Ingestion
        </div>
        <button 
          onClick={toggleAutoMode}
          style={{
            background: isAutoMode ? 'var(--accent-red)' : 'var(--accent-blue)',
            color: '#fff',
            border: 'none',
            padding: '5px 10px',
            borderRadius: '8px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '5px',
            fontSize: '0.8rem'
          }}
        >
          <Camera size={14} />
          {isAutoMode ? 'Stop Auto CCTV' : 'Start Auto CCTV'}
        </button>
      </div>
      
      <div className="panel-content" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        {!isAutoMode && (
          <div 
            onClick={() => fileInputRef.current.click()}
            style={{
              border: '2px dashed var(--border-glass)',
              borderRadius: '12px',
              padding: '40px 20px',
              textAlign: 'center',
              cursor: 'pointer',
              transition: 'all 0.3s ease',
              background: 'rgba(0,0,0,0.2)'
            }}
            onMouseOver={(e) => e.currentTarget.style.borderColor = 'var(--accent-blue)'}
            onMouseOut={(e) => e.currentTarget.style.borderColor = 'var(--border-glass)'}
          >
            <UploadCloud size={40} color="var(--text-secondary)" style={{ margin: '0 auto 10px' }} />
            <p style={{ color: 'var(--text-secondary)' }}>Click to upload CCTV / User footage</p>
            <input 
              type="file" 
              accept="image/*,video/*" 
              ref={fileInputRef} 
              style={{ display: 'none' }} 
              onChange={handleFileChange}
            />
          </div>
        )}

        {/* Video element for Auto Mode */}
        <div style={{ display: isAutoMode ? 'block' : 'none', borderRadius: '12px', overflow: 'hidden', border: '1px solid var(--border-glass)' }}>
          <video 
            ref={videoRef} 
            autoPlay 
            playsInline 
            muted 
            style={{ width: '100%', display: 'block', backgroundColor: '#000' }} 
          />
          <div style={{ padding: '8px', background: 'var(--accent-red)', fontSize: '0.8rem', textAlign: 'center', fontWeight: 'bold' }}>
            <span className="pulse-red" style={{ display: 'inline-block', width: '8px', height: '8px', borderRadius: '50%', background: '#fff', marginRight: '5px' }}></span>
            LIVE CCTV FEED ACTIVE
          </div>
          <div style={{ padding: '4px', background: 'rgba(0,0,0,0.5)', fontSize: '0.7rem', textAlign: 'center', color: '#ccc' }}>
            Location: {cameraLocation}
          </div>
        </div>
        
        {/* Hidden canvas for taking snapshots */}
        <canvas ref={canvasRef} style={{ display: 'none' }} />

        {/* Preview for manual upload */}
        {previewUrl && !isAutoMode && (
          <div style={{ borderRadius: '12px', overflow: 'hidden', border: '1px solid var(--border-glass)' }}>
            <img src={previewUrl} alt="Incident Preview" style={{ width: '100%', display: 'block' }} />
            <div style={{ padding: '8px', background: 'var(--accent-blue)', fontSize: '0.8rem', textAlign: 'center', fontWeight: 'bold' }}>
              STATIC IMAGE UPLOADED
            </div>
          </div>
        )}

        {incidentData && (
          <div style={{ marginTop: 'auto', background: 'rgba(255, 75, 75, 0.1)', padding: '15px', borderRadius: '12px', border: '1px solid rgba(255, 75, 75, 0.3)' }} className="pulse-red">
            <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--accent-red)', marginBottom: '10px' }}>
              <AlertTriangle size={18} /> Severity: {incidentData.severity}
            </h3>
            <p style={{ fontSize: '0.9rem', marginBottom: '5px' }}><strong>Location:</strong> {incidentData.location}</p>
            <p style={{ fontSize: '0.9rem' }}><strong>Action Taken:</strong> {incidentData.action}</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default LeftPanel;
