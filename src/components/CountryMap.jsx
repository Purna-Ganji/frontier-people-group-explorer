import { useMemo } from 'react'
import { geoNaturalEarth1, geoPath } from 'd3-geo'
import { feature } from 'topojson-client'
import world from 'world-atlas/countries-110m.json'

const WIDTH = 900
const HEIGHT = 420

// Countries too small for the 110m world map are drawn as dots instead.
const SMALL_COUNTRIES = {
  Comoros: [43.33, -11.7],
}

const countries = feature(world, world.objects.countries).features

// Sequential color steps (light to dark) for 1, 2–3, 4–7 and 8+ groups.
const STEPS = [
  { min: 8, color: '#08306b' },
  { min: 4, color: '#2171b5' },
  { min: 2, color: '#6baed6' },
  { min: 1, color: '#c6dbef' },
]

function colorFor(count) {
  return STEPS.find(step => count >= step.min)?.color ?? '#eef0f2'
}

export default function CountryMap({ counts, allCountries, selected, onSelect }) {
  const { path, projection } = useMemo(() => {
    // Fit the projection to the countries that appear anywhere in the dataset.
    const inData = countries.filter(c => allCountries.includes(c.properties.name))
    const projection = geoNaturalEarth1().fitExtent(
      [[10, 10], [WIDTH - 10, HEIGHT - 10]],
      { type: 'FeatureCollection', features: inData }
    )
    return { path: geoPath(projection), projection }
  }, [allCountries])

  const handleSelect = name => {
    if (!allCountries.includes(name)) return
    onSelect(selected === name ? '' : name)
  }

  return (
    <figure className="map">
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role="img"
        aria-label="Map of the number of matching people groups by country"
      >
        {countries.map(country => {
          const name = country.properties.name
          const count = counts.get(name) ?? 0
          const clickable = allCountries.includes(name)
          return (
            <path
              key={country.id ?? name}
              d={path(country)}
              fill={colorFor(count)}
              stroke={selected === name ? '#d94801' : '#ffffff'}
              strokeWidth={selected === name ? 2 : 0.5}
              className={clickable ? 'map-country clickable' : 'map-country'}
              onClick={() => handleSelect(name)}
            >
              <title>{clickable ? `${name}: ${count} group${count === 1 ? '' : 's'}` : name}</title>
            </path>
          )
        })}

        {Object.entries(SMALL_COUNTRIES)
          .filter(([name]) => allCountries.includes(name))
          .map(([name, coords]) => {
            const [x, y] = projection(coords)
            const count = counts.get(name) ?? 0
            return (
              <circle
                key={name}
                cx={x}
                cy={y}
                r={5}
                fill={colorFor(count)}
                stroke={selected === name ? '#d94801' : '#444'}
                strokeWidth={1}
                className="map-country clickable"
                onClick={() => handleSelect(name)}
              >
                <title>{`${name}: ${count} group${count === 1 ? '' : 's'}`}</title>
              </circle>
            )
          })}
      </svg>

      <figcaption className="map-legend">
        <span>Groups per country:</span>
        {[...STEPS].reverse().map((step, i, arr) => {
          const next = arr[i + 1]
          const label = next ? (next.min - 1 === step.min ? `${step.min}` : `${step.min}–${next.min - 1}`) : `${step.min}+`
          return (
            <span key={step.min} className="legend-item">
              <i style={{ background: step.color }} /> {label}
            </span>
          )
        })}
        <span className="legend-hint">Click a country to filter.</span>
      </figcaption>
    </figure>
  )
}
