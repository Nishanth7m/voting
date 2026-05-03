import React, { useState, useEffect, useRef, useCallback } from 'react'

const MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || ''

/**
 * PollingLocator - Google Maps component for finding polling places.
 * Uses geolocation and Maps Places API for nearby search.
 */
export default function PollingLocator() {
  const mapRef = useRef(null)
  const mapInstance = useRef(null)
  const [mapLoaded, setMapLoaded] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [results, setResults] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [userLocation, setUserLocation] = useState(null)
  const markersRef = useRef([])

  // Load Google Maps script
  useEffect(() => {
    if (!MAPS_API_KEY) {
      setError('Google Maps API key not configured. Set VITE_GOOGLE_MAPS_API_KEY in your .env file.')
      return
    }
    if (window.google?.maps) { setMapLoaded(true); return }

    const script = document.createElement('script')
    script.src = `https://maps.googleapis.com/maps/api/js?key=${MAPS_API_KEY}&libraries=places`
    script.async = true
    script.defer = true
    script.onload = () => setMapLoaded(true)
    script.onerror = () => setError('Failed to load Google Maps. Check your API key.')
    document.head.appendChild(script)
  }, [])

  // Initialize map once loaded
  useEffect(() => {
    if (!mapLoaded || !mapRef.current) return

    mapInstance.current = new window.google.maps.Map(mapRef.current, {
      center: { lat: 37.7749, lng: -122.4194 },
      zoom: 12,
      mapTypeControl: false,
      streetViewControl: false,
      styles: [
        { elementType: 'geometry', stylers: [{ color: '#f0ece0' }] },
        { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#aad3df' }] },
        { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#ffffff' }] },
        { featureType: 'poi', stylers: [{ visibility: 'simplified' }] },
      ]
    })

    // Try geolocation
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const loc = { lat: pos.coords.latitude, lng: pos.coords.longitude }
          setUserLocation(loc)
          mapInstance.current.setCenter(loc)
          new window.google.maps.Marker({
            position: loc,
            map: mapInstance.current,
            title: 'Your location',
            icon: {
              path: window.google.maps.SymbolPath.CIRCLE,
              scale: 8, fillColor: '#1a3a6b',
              fillOpacity: 1, strokeWeight: 2, strokeColor: 'white'
            }
          })
        },
        () => {} // Silently ignore if denied
      )
    }
  }, [mapLoaded])

  const clearMarkers = useCallback(() => {
    markersRef.current.forEach(m => m.setMap(null))
    markersRef.current = []
  }, [])

  const searchPollingPlaces = useCallback(async () => {
    if (!mapLoaded || !mapInstance.current) return
    setLoading(true)
    setError(null)
    clearMarkers()

    try {
      let searchCenter = userLocation || { lat: 37.7749, lng: -122.4194 }

      // Geocode the search query if provided
      if (searchQuery.trim()) {
        const geocoder = new window.google.maps.Geocoder()
        const result = await new Promise((resolve, reject) => {
          geocoder.geocode({ address: searchQuery }, (results, status) => {
            if (status === 'OK' && results[0]) resolve(results[0])
            else reject(new Error('Address not found'))
          })
        })
        searchCenter = result.geometry.location
        mapInstance.current.setCenter(searchCenter)
        mapInstance.current.setZoom(13)
      }

      // Search for polling places and election offices
      const service = new window.google.maps.places.PlacesService(mapInstance.current)
      const searchTerms = ['polling place', 'election office', 'voting center']
      const allResults = []

      for (const term of searchTerms) {
        await new Promise((resolve) => {
          service.nearbySearch({
            location: searchCenter,
            radius: 8000,
            keyword: term
          }, (results, status) => {
            if (status === window.google.maps.places.PlacesServiceStatus.OK && results) {
              allResults.push(...results.slice(0, 3))
            }
            resolve()
          })
        })
      }

      // Deduplicate by place_id
      const seen = new Set()
      const unique = allResults.filter(r => {
        if (seen.has(r.place_id)) return false
        seen.add(r.place_id); return true
      }).slice(0, 8)

      // Add markers
      unique.forEach((place, i) => {
        const marker = new window.google.maps.Marker({
          position: place.geometry.location,
          map: mapInstance.current,
          title: place.name,
          label: {
            text: String(i + 1),
            color: 'white', fontWeight: 'bold', fontSize: '12px'
          },
          icon: {
            path: window.google.maps.SymbolPath.BACKWARD_CLOSED_ARROW,
            scale: 8, fillColor: '#f5a623',
            fillOpacity: 1, strokeWeight: 1, strokeColor: '#0f2040'
          },
          animation: window.google.maps.Animation.DROP
        })
        markersRef.current.push(marker)
      })

      setResults(unique)
      if (unique.length === 0) {
        setError('No polling locations found nearby. Try searching a specific address.')
      }
    } catch (err) {
      setError(err.message || 'Search failed. Try a different address.')
    } finally {
      setLoading(false)
    }
  }, [mapLoaded, userLocation, searchQuery, clearMarkers])

  const getDirections = useCallback((place) => {
    const dest = encodeURIComponent(place.vicinity || place.name)
    window.open(`https://www.google.com/maps/dir/?api=1&destination=${dest}`, '_blank', 'noopener')
  }, [])

  return (
    <section aria-label="Polling location finder">
      {/* Search bar */}
      <div style={{
        display: 'flex', gap: '0.75rem',
        marginBottom: '1rem', flexWrap: 'wrap'
      }}>
        <input
          type="text"
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && searchPollingPlaces()}
          placeholder="Enter your address or ZIP code"
          aria-label="Search address for polling locations"
          style={{
            flex: 1, minWidth: 200,
            padding: '0.7rem 1rem',
            border: '1px solid var(--gray-300)',
            borderRadius: 'var(--radius-sm)',
            fontSize: '0.95rem',
            fontFamily: 'var(--font-body)',
            outline: 'none'
          }}
          onFocus={e => e.target.style.borderColor = 'var(--navy-light)'}
          onBlur={e => e.target.style.borderColor = 'var(--gray-300)'}
        />
        <button
          onClick={searchPollingPlaces}
          disabled={loading || !mapLoaded}
          aria-label="Search for polling locations"
          className="btn btn-primary"
        >
          {loading ? '⏳ Searching...' : '🔍 Find Polling Places'}
        </button>
      </div>

      {/* Map */}
      {error && !mapLoaded ? (
        <div
          role="alert"
          style={{
            padding: '2rem', textAlign: 'center',
            background: '#fff5f5', border: '1px solid #fed7d7',
            borderRadius: 'var(--radius)', color: 'var(--red)'
          }}
        >
          <p style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>🗺️</p>
          <p>{error}</p>
        </div>
      ) : (
        <div
          ref={mapRef}
          aria-label="Map showing polling locations"
          role="region"
          style={{
            height: 340, borderRadius: 'var(--radius)',
            border: '1px solid var(--gray-200)',
            overflow: 'hidden',
            background: 'var(--gray-100)'
          }}
        />
      )}

      {/* Error */}
      {error && mapLoaded && (
        <div role="alert" style={{
          marginTop: '0.75rem', padding: '0.75rem 1rem',
          background: '#fff7ed', border: '1px solid var(--amber-light)',
          borderRadius: 'var(--radius-sm)', color: '#92400e', fontSize: '0.9rem'
        }}>
          ⚠️ {error}
        </div>
      )}

      {/* Results */}
      {results.length > 0 && (
        <div style={{ marginTop: '1rem' }}>
          <h3 style={{
            fontSize: '0.9rem', fontWeight: 600,
            color: 'var(--text-muted)', marginBottom: '0.75rem',
            textTransform: 'uppercase', letterSpacing: '0.05em'
          }}>
            {results.length} locations found nearby
          </h3>
          <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {results.map((place, i) => (
              <li key={place.place_id}>
                <div style={{
                  display: 'flex', alignItems: 'center',
                  gap: '0.75rem', padding: '0.75rem',
                  background: 'var(--gray-100)',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--gray-200)'
                }}>
                  <span style={{
                    width: 28, height: 28, borderRadius: '50%',
                    background: 'var(--amber)', color: 'var(--navy)',
                    fontWeight: 700, fontSize: '0.85rem',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    flexShrink: 0
                  }} aria-hidden="true">{i + 1}</span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-primary)', marginBottom: '0.15rem' }}>
                      {place.name}
                    </p>
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      {place.vicinity}
                      {place.rating && ` · ⭐ ${place.rating}`}
                    </p>
                  </div>
                  <button
                    onClick={() => getDirections(place)}
                    aria-label={`Get directions to ${place.name}`}
                    className="btn btn-ghost"
                    style={{ fontSize: '0.8rem', flexShrink: 0 }}
                  >
                    🗺 Directions
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}
