import React from 'react'

export default function Glossary({ glossary, onClose }) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2>Ayurveda, in plain words</h2>
          <button className="x" onClick={onClose}>
            ×
          </button>
        </div>
        <div className="glossary">
          {glossary.map((g) => (
            <div key={g.term} className="gloss-item">
              <div className="gloss-head">
                <span className="gloss-icon">{g.icon}</span>
                <div>
                  <strong>{g.term}</strong>
                  <span className="gloss-short">{g.short}</span>
                </div>
              </div>
              <p>{g.text}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
