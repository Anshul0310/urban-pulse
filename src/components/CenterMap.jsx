import React, { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { Map as MapIcon } from 'lucide-react';

// Fix leafet default icon issue
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Component to recenter map when incident location changes
const Recenter = ({ lat, lng }) => {
  const map = useMap();
  useEffect(() => {
    map.setView([lat, lng], 14, { animate: true });
  }, [lat, lng, map]);
  return null;
};

const CenterMap = ({ incidentData }) => {
  // Default to Bengaluru center
  const defaultCenter = [12.9716, 77.5946];
  
  // Fake coordinates for demo locations
  const locationCoords = {
    "Silk Board": [12.9172, 77.6228],
    "Koramangala": [12.9352, 77.6245],
    "Indiranagar": [12.9784, 77.6408],
  };

  const center = incidentData && incidentData.coords 
    ? incidentData.coords 
    : (incidentData && locationCoords[incidentData.location] ? locationCoords[incidentData.location] : defaultCenter);

  return (
    <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div className="panel-header" style={{ borderBottom: '1px solid var(--border-glass)' }}>
        <MapIcon size={20} color="var(--accent-green)" />
        <span className="gradient-text">Live Crisis Map</span>
      </div>
      
      <div style={{ flex: 1, position: 'relative' }}>
        <MapContainer center={center} zoom={12} style={{ height: '100%', width: '100%', background: '#1a1c23' }}>
          <TileLayer
            attribution='&copy; OpenStreetMap contributors'
            url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
          />
          <Recenter lat={center[0]} lng={center[1]} />
          
          {incidentData && (
            <>
              <Marker position={center}>
                <Popup>
                  <strong>{incidentData.location}</strong><br/>
                  Severity: {incidentData.severity}
                </Popup>
              </Marker>
              <Circle 
                center={center} 
                pathOptions={{ color: 'red', fillColor: '#ff4b4b', fillOpacity: 0.4 }} 
                radius={800} 
              />
            </>
          )}
        </MapContainer>

        {/* Overlay for premium look */}
        <div style={{
          position: 'absolute',
          top: 0, left: 0, right: 0, bottom: 0,
          pointerEvents: 'none',
          boxShadow: 'inset 0 0 40px var(--bg-primary)',
          zIndex: 400
        }}></div>
      </div>
    </div>
  );
};

export default CenterMap;
