import React, { useState, useEffect } from 'react';
import { PlusCircle, MinusCircle, Package, TrendingUp, DollarSign, X, Repeat, Trash2 } from 'lucide-react';

export default function PuffDashboard() {
  const [data, setData] = useState({
    stockVadim: {},
    stockLilian: {},
    ventesTotal: 0,
    fraisLivraison: 0,
    achats: 0,
    historique: []
  });
  
  const [loading, setLoading] = useState(true);
  const [showAchat, setShowAchat] = useState(false);
  const [showVente, setShowVente] = useState(false);
  const [showTransfert, setShowTransfert] = useState(false);
  const [showConfirmSuppr, setShowConfirmSuppr] = useState(false);
  const [showGestionStock, setShowGestionStock] = useState(false);
  const [actionASupprimer, setActionASupprimer] = useState(null);
  
  const [gestionPersonne, setGestionPersonne] = useState('');
  const [gestionGout, setGestionGout] = useState('');
  const [gestionQte, setGestionQte] = useState(1);
  
  const [nouveauGout, setNouveauGout] = useState('');
  const [achatVadim, setAchatVadim] = useState(0);
  const [achatLilian, setAchatLilian] = useState(0);
  
  const [nbPuffs, setNbPuffs] = useState(1);
  const [puffsVente, setPuffsVente] = useState([{ gout: '' }]);
  const [venteLivraison, setVenteLivraison] = useState(false);
  
  const [transfertDe, setTransfertDe] = useState('');
  const [transfertGout, setTransfertGout] = useState('');
  const [transfertQte, setTransfertQte] = useState(1);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const result = await window.storage.get('puff-dashboard-data', true);
      if (result) {
        setData(JSON.parse(result.value));
      }
    } catch (error) {
      console.log('Première utilisation');
    } finally {
      setLoading(false);
    }
  };

  const saveData = async (newData) => {
    setData(newData);
    try {
      await window.storage.set('puff-dashboard-data', JSON.stringify(newData), true);
    } catch (error) {
      console.error('Erreur:', error);
    }
  };

  const ajouterCarton = () => {
    if (!nouveauGout.trim()) {
      alert('Entrez le goût');
      return;
    }

    const total = achatVadim + achatLilian;
    if (total !== 10) {
      alert('Le total doit être exactement 10 puffs');
      return;
    }

    const gout = nouveauGout.trim();
    const newStockVadim = { ...data.stockVadim };
    const newStockLilian = { ...data.stockLilian };

    if (achatVadim > 0) {
      newStockVadim[gout] = (newStockVadim[gout] || 0) + achatVadim;
    }
    if (achatLilian > 0) {
      newStockLilian[gout] = (newStockLilian[gout] || 0) + achatLilian;
    }

    saveData({
      ...data,
      stockVadim: newStockVadim,
      stockLilian: newStockLilian,
      achats: data.achats + 70,
      historique: [{
        id: Date.now(),
        date: new Date().toLocaleString('fr-FR'),
        type: 'Achat',
        details: `${gout} (V:${achatVadim} L:${achatLilian})`,
        montant: -70
      }, ...data.historique]
    });

    setShowAchat(false);
    setNouveauGout('');
    setAchatVadim(0);
    setAchatLilian(0);
  };

  const vendrePuffs = () => {
    for (let puff of puffsVente) {
      if (!puff.gout) {
        alert('Sélectionnez tous les goûts');
        return;
      }
    }

    const stocksUtilises = { Vadim: {}, Lilian: {} };
    for (let puff of puffsVente) {
      const stockV = data.stockVadim[puff.gout] || 0;
      const stockL = data.stockLilian[puff.gout] || 0;
      const utilisesV = stocksUtilises.Vadim[puff.gout] || 0;
      const utilisesL = stocksUtilises.Lilian[puff.gout] || 0;
      
      if (stockV > utilisesV) {
        stocksUtilises.Vadim[puff.gout] = utilisesV + 1;
      } else if (stockL > utilisesL) {
        stocksUtilises.Lilian[puff.gout] = utilisesL + 1;
      } else {
        alert(`Stock insuffisant pour ${puff.gout}`);
        return;
      }
    }

    const newStockVadim = { ...data.stockVadim };
    const newStockLilian = { ...data.stockLilian };
    
    for (let gout in stocksUtilises.Vadim) {
      newStockVadim[gout] -= stocksUtilises.Vadim[gout];
      if (newStockVadim[gout] === 0) delete newStockVadim[gout];
    }
    
    for (let gout in stocksUtilises.Lilian) {
      newStockLilian[gout] -= stocksUtilises.Lilian[gout];
      if (newStockLilian[gout] === 0) delete newStockLilian[gout];
    }

    const goûtsVendus = puffsVente.map(p => p.gout).join(', ');
    const montantVente = (nbPuffs * 10) + (venteLivraison ? 5 : 0);

    saveData({
      ...data,
      stockVadim: newStockVadim,
      stockLilian: newStockLilian,
      ventesTotal: data.ventesTotal + (nbPuffs * 10),
      fraisLivraison: data.fraisLivraison + (venteLivraison ? 5 : 0),
      historique: [{
        id: Date.now(),
        date: new Date().toLocaleString('fr-FR'),
        type: 'Vente',
        details: `${nbPuffs}× (${goûtsVendus})${venteLivraison ? ' +Liv' : ''}`,
        montant: montantVente
      }, ...data.historique]
    });

    setShowVente(false);
    setNbPuffs(1);
    setPuffsVente([{ gout: '' }]);
    setVenteLivraison(false);
  };

  const transfererStock = () => {
    if (!transfertDe || !transfertGout || transfertQte <= 0) {
      alert('Complétez les champs');
      return;
    }

    const stockSource = transfertDe === 'Vadim' ? data.stockVadim : data.stockLilian;
    if ((stockSource[transfertGout] || 0) < transfertQte) {
      alert('Stock insuffisant');
      return;
    }

    const transfertVers = transfertDe === 'Vadim' ? 'Lilian' : 'Vadim';
    const newStockVadim = { ...data.stockVadim };
    const newStockLilian = { ...data.stockLilian };

    if (transfertDe === 'Vadim') {
      newStockVadim[transfertGout] -= transfertQte;
      if (newStockVadim[transfertGout] === 0) delete newStockVadim[transfertGout];
      newStockLilian[transfertGout] = (newStockLilian[transfertGout] || 0) + transfertQte;
    } else {
      newStockLilian[transfertGout] -= transfertQte;
      if (newStockLilian[transfertGout] === 0) delete newStockLilian[transfertGout];
      newStockVadim[transfertGout] = (newStockVadim[transfertGout] || 0) + transfertQte;
    }

    saveData({
      ...data,
      stockVadim: newStockVadim,
      stockLilian: newStockLilian,
      historique: [{
        id: Date.now(),
        date: new Date().toLocaleString('fr-FR'),
        type: 'Transfert',
        details: `${transfertDe}→${transfertVers}: ${transfertQte}× ${transfertGout}`,
        montant: 0
      }, ...data.historique]
    });

    setShowTransfert(false);
    setTransfertDe('');
    setTransfertGout('');
    setTransfertQte(1);
  };

  const demanderSuppression = (id) => {
    setActionASupprimer(id);
    setShowConfirmSuppr(true);
  };

  const confirmerSuppression = () => {
    if (!actionASupprimer) return;
    
    const action = data.historique.find(item => item.id === actionASupprimer);
    
    if (!action) {
      alert('Action introuvable');
      setShowConfirmSuppr(false);
      setActionASupprimer(null);
      return;
    }

    const newStockVadim = { ...data.stockVadim };
    const newStockLilian = { ...data.stockLilian };
    let newAchats = data.achats;
    let newVentesTotal = data.ventesTotal;
    let newFraisLivraison = data.fraisLivraison;

    // Inverser les effets selon le type d'action
    if (action.type === 'Achat') {
      const match = action.details.match(/(.+) \(V:(\d+) L:(\d+)\)/);
      if (match) {
        const gout = match[1];
        const qtVadim = parseInt(match[2]);
        const qtLilian = parseInt(match[3]);
        
        if (qtVadim > 0) {
          newStockVadim[gout] = (newStockVadim[gout] || 0) - qtVadim;
          if (newStockVadim[gout] <= 0) delete newStockVadim[gout];
        }
        if (qtLilian > 0) {
          newStockLilian[gout] = (newStockLilian[gout] || 0) - qtLilian;
          if (newStockLilian[gout] <= 0) delete newStockLilian[gout];
        }
        
        newAchats -= 70;
      }
    } 
    else if (action.type === 'Vente') {
      const match = action.details.match(/(\d+)× \((.+)\)(\s\+Liv)?/);
      if (match) {
        const nbPuffs = parseInt(match[1]);
        const gouts = match[2].split(', ');
        const avecLivraison = !!match[3];
        
        for (let gout of gouts) {
          newStockVadim[gout] = (newStockVadim[gout] || 0) + 1;
        }
        
        newVentesTotal -= nbPuffs * 10;
        if (avecLivraison) {
          newFraisLivraison -= 5;
        }
      }
    }
    else if (action.type === 'Transfert') {
      const match = action.details.match(/(.+)→(.+): (\d+)× (.+)/);
      if (match) {
        const de = match[1];
        const qte = parseInt(match[3]);
        const gout = match[4];
        
        if (de === 'Vadim') {
          newStockVadim[gout] = (newStockVadim[gout] || 0) + qte;
          newStockLilian[gout] = (newStockLilian[gout] || 0) - qte;
          if (newStockLilian[gout] <= 0) delete newStockLilian[gout];
        } else {
          newStockLilian[gout] = (newStockLilian[gout] || 0) + qte;
          newStockVadim[gout] = (newStockVadim[gout] || 0) - qte;
          if (newStockVadim[gout] <= 0) delete newStockVadim[gout];
        }
      }
    }
    else if (action.type === 'Retrait stock') {
      const match = action.details.match(/(.+): (\d+)× (.+)/);
      if (match) {
        const personne = match[1];
        const qte = parseInt(match[2]);
        const gout = match[3];
        
        // Remettre le stock
        if (personne === 'Vadim') {
          newStockVadim[gout] = (newStockVadim[gout] || 0) + qte;
        } else {
          newStockLilian[gout] = (newStockLilian[gout] || 0) + qte;
        }
      }
    }

    const newData = {
      ...data,
      stockVadim: newStockVadim,
      stockLilian: newStockLilian,
      achats: newAchats,
      ventesTotal: newVentesTotal,
      fraisLivraison: newFraisLivraison,
      historique: data.historique.filter(item => item.id !== actionASupprimer)
    };
    
    saveData(newData);
    setShowConfirmSuppr(false);
    setActionASupprimer(null);
  };

  const retirerStock = () => {
    if (!gestionPersonne || !gestionGout || gestionQte <= 0) {
      alert('Complétez tous les champs');
      return;
    }

    const stock = gestionPersonne === 'Vadim' ? data.stockVadim : data.stockLilian;
    if ((stock[gestionGout] || 0) < gestionQte) {
      alert('Stock insuffisant');
      return;
    }

    const newStockVadim = { ...data.stockVadim };
    const newStockLilian = { ...data.stockLilian };

    if (gestionPersonne === 'Vadim') {
      newStockVadim[gestionGout] -= gestionQte;
      if (newStockVadim[gestionGout] <= 0) delete newStockVadim[gestionGout];
    } else {
      newStockLilian[gestionGout] -= gestionQte;
      if (newStockLilian[gestionGout] <= 0) delete newStockLilian[gestionGout];
    }

    saveData({
      ...data,
      stockVadim: newStockVadim,
      stockLilian: newStockLilian,
      historique: [{
        id: Date.now(),
        date: new Date().toLocaleString('fr-FR'),
        type: 'Retrait stock',
        details: `${gestionPersonne}: ${gestionQte}× ${gestionGout}`,
        montant: 0
      }, ...data.historique]
    });

    setShowGestionStock(false);
    setGestionPersonne('');
    setGestionGout('');
    setGestionQte(1);
  };

  const ajusterNbPuffs = (nb) => {
    setNbPuffs(nb);
    const newPuffs = [];
    for (let i = 0; i < nb; i++) {
      newPuffs.push(puffsVente[i] || { gout: '' });
    }
    setPuffsVente(newPuffs);
  };

  const updatePuffGout = (index, gout) => {
    const newPuffs = [...puffsVente];
    newPuffs[index] = { gout };
    setPuffsVente(newPuffs);
  };

  const compterStock = (stock) => Object.values(stock).reduce((s, q) => s + q, 0);
  const stockTotalVadim = compterStock(data.stockVadim);
  const stockTotalLilian = compterStock(data.stockLilian);
  const stockTotal = stockTotalVadim + stockTotalLilian;
  const caTotal = data.ventesTotal + data.fraisLivraison;
  const benefice = caTotal - data.achats;
  const beneficePrevu = benefice + (stockTotal * 3); // 10€ vente - 7€ coût = 3€ bénéf par puff

  const tousLesGoûts = [...new Set([...Object.keys(data.stockVadim), ...Object.keys(data.stockLilian)])].sort();

  // Détail des stocks par goût
  const detailStocks = {};
  for (let gout of tousLesGoûts) {
    detailStocks[gout] = {
      vadim: data.stockVadim[gout] || 0,
      lilian: data.stockLilian[gout] || 0,
      total: (data.stockVadim[gout] || 0) + (data.stockLilian[gout] || 0)
    };
  }

  if (loading) {
    return <div className="min-h-screen bg-gradient-to-br from-purple-600 to-blue-600 flex items-center justify-center"><div className="text-white text-xl">Chargement...</div></div>;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-600 to-blue-600 p-4 pb-20">
      <div className="max-w-4xl mx-auto space-y-4">
        
        <div className="bg-white rounded-2xl shadow-xl p-6">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">🌟 Dashboard Puffs</h1>
          <p className="text-gray-600">Vadim & Lilian</p>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="bg-white rounded-xl shadow-lg p-5">
            <div className="flex items-center gap-3 mb-2">
              <Package className="text-purple-600" size={24} />
              <span className="text-gray-600 font-medium">Stock Total</span>
            </div>
            <div className="text-3xl font-bold text-gray-800">{stockTotal}</div>
            <div className="text-sm text-gray-500 mt-1">Valeur: {stockTotal * 7}€</div>
          </div>

          <div className="bg-white rounded-xl shadow-lg p-5">
            <div className="flex items-center gap-3 mb-2">
              <TrendingUp className="text-green-600" size={24} />
              <span className="text-gray-600 font-medium">CA Total</span>
            </div>
            <div className="text-3xl font-bold text-gray-800">{caTotal}€</div>
            <div className="text-sm text-gray-500 mt-1">V: {data.ventesTotal}€ L: {data.fraisLivraison}€</div>
          </div>
        </div>

        <div className="bg-gradient-to-r from-green-500 to-emerald-600 rounded-xl shadow-lg p-6 text-white">
          <div className="flex items-center gap-3 mb-2">
            <DollarSign size={28} />
            <span className="text-lg font-medium">Bénéfice</span>
          </div>
          <div className="text-4xl font-bold">{benefice}€</div>
          <div className="text-sm opacity-90 mt-2">
            Prévu (si tout vendu): <span className="font-bold">{beneficePrevu}€</span>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <button onClick={() => setShowAchat(true)} className="bg-purple-600 hover:bg-purple-700 text-white py-4 rounded-xl font-medium flex flex-col items-center gap-2 shadow-lg">
            <PlusCircle size={28} />
            <span className="text-sm">Acheter</span>
          </button>
          
          <button onClick={() => setShowVente(true)} className="bg-green-600 hover:bg-green-700 text-white py-4 rounded-xl font-medium flex flex-col items-center gap-2 shadow-lg">
            <MinusCircle size={28} />
            <span className="text-sm">Vendre</span>
          </button>
          
          <button onClick={() => setShowTransfert(true)} className="bg-orange-600 hover:bg-orange-700 text-white py-4 rounded-xl font-medium flex flex-col items-center gap-2 shadow-lg">
            <Repeat size={28} />
            <span className="text-sm">Transférer</span>
          </button>
        </div>

        <div className="bg-white rounded-xl shadow-lg p-6">
          <h2 className="text-xl font-bold text-gray-800 mb-4">📊 Détail des Stocks par Goût</h2>
          
          {Object.keys(detailStocks).length === 0 ? (
            <p className="text-gray-500 text-center py-8">Aucun stock</p>
          ) : (
            <div className="space-y-3">
              {Object.entries(detailStocks).map(([gout, stock]) => (
                <div key={gout} className="bg-gray-50 rounded-lg p-4">
                  <div className="flex justify-between items-center mb-2">
                    <span className="font-bold text-gray-800 text-lg">{gout}</span>
                    <span className="text-2xl font-bold text-purple-600">{stock.total}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div className="bg-blue-100 rounded px-3 py-2">
                      <span className="text-blue-700 font-medium">Vadim:</span>
                      <span className="ml-2 text-blue-900 font-bold">{stock.vadim}</span>
                    </div>
                    <div className="bg-purple-100 rounded px-3 py-2">
                      <span className="text-purple-700 font-medium">Lilian:</span>
                      <span className="ml-2 text-purple-900 font-bold">{stock.lilian}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl shadow-lg p-6">
          <h2 className="text-xl font-bold text-gray-800 mb-4">📋 Historique</h2>
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {data.historique.length === 0 ? (
              <p className="text-gray-500 text-center py-8">Aucune transaction</p>
            ) : (
              data.historique.map((item) => (
                <div key={item.id} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                  <div className="flex-1">
                    <div className="font-medium text-gray-800">{item.type}</div>
                    <div className="text-sm text-gray-600">{item.details}</div>
                    <div className="text-xs text-gray-500">{item.date}</div>
                  </div>
                  <div className="flex items-center gap-3">
                    {item.montant !== 0 && (
                      <div className={`font-bold text-lg ${item.montant > 0 ? 'text-green-600' : 'text-red-600'}`}>
                        {item.montant > 0 ? '+' : ''}{item.montant}€
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => demanderSuppression(item.id)}
                      className="text-red-500 hover:text-red-700 hover:bg-red-50 p-2 rounded transition flex-shrink-0"
                      title="Supprimer"
                    >
                      <Trash2 size={20} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

      </div>

      {showAchat && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full">
            <div className="flex justify-between mb-4">
              <h3 className="text-2xl font-bold">Acheter un Carton</h3>
              <button onClick={() => {setShowAchat(false); setNouveauGout(''); setAchatVadim(0); setAchatLilian(0);}}><X size={24} /></button>
            </div>
            <input
              type="text"
              value={nouveauGout}
              onChange={(e) => setNouveauGout(e.target.value)}
              placeholder="Goût (ex: Fraise)"
              className="w-full px-4 py-3 border-2 rounded-lg mb-4 text-lg"
            />
            <div className="space-y-3 mb-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Pour Vadim</label>
                <input
                  type="number"
                  min="0"
                  max="10"
                  value={achatVadim}
                  onChange={(e) => setAchatVadim(parseInt(e.target.value) || 0)}
                  className="w-full px-4 py-3 border-2 border-blue-300 rounded-lg text-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Pour Lilian</label>
                <input
                  type="number"
                  min="0"
                  max="10"
                  value={achatLilian}
                  onChange={(e) => setAchatLilian(parseInt(e.target.value) || 0)}
                  className="w-full px-4 py-3 border-2 border-purple-300 rounded-lg text-lg"
                />
              </div>
              <div className={`text-sm p-3 rounded ${achatVadim + achatLilian === 10 ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                Total: <strong>{achatVadim + achatLilian}</strong> / 10 puffs
              </div>
            </div>
            <button onClick={ajouterCarton} className="w-full bg-purple-600 hover:bg-purple-700 text-white py-3 rounded-lg font-medium">
              Acheter pour 70€
            </button>
          </div>
        </div>
      )}

      {showVente && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full max-h-screen overflow-y-auto">
            <div className="flex justify-between mb-4">
              <h3 className="text-2xl font-bold">Vente</h3>
              <button onClick={() => {setShowVente(false); setNbPuffs(1); setPuffsVente([{gout:''}]); setVenteLivraison(false);}}><X size={24} /></button>
            </div>
            <input type="number" min="1" value={nbPuffs} onChange={(e) => ajusterNbPuffs(parseInt(e.target.value) || 1)} placeholder="Nombre" className="w-full px-4 py-3 border-2 rounded-lg mb-4" />
            <div className="space-y-3 mb-4">
              {puffsVente.map((p, i) => (
                <div key={i}>
                  <label className="text-xs text-gray-500">Puff #{i + 1}</label>
                  <select value={p.gout} onChange={(e) => updatePuffGout(i, e.target.value)} className="w-full px-4 py-2 border-2 rounded-lg">
                    <option value="">-- Goût --</option>
                    {tousLesGoûts.map((g) => {
                      const total = (data.stockVadim[g] || 0) + (data.stockLilian[g] || 0);
                      return <option key={g} value={g}>{g} ({total})</option>;
                    })}
                  </select>
                </div>
              ))}
            </div>
            <label className="flex items-center gap-3 bg-green-50 border-2 border-green-200 rounded-lg p-4 mb-4 cursor-pointer">
              <input type="checkbox" checked={venteLivraison} onChange={(e) => setVenteLivraison(e.target.checked)} className="w-5 h-5" />
              <span>Frais livraison (+5€)</span>
            </label>
            <div className="bg-gray-50 p-4 rounded-lg mb-4">
              <div className="text-lg font-bold">Total: {(nbPuffs * 10) + (venteLivraison ? 5 : 0)}€</div>
            </div>
            <button onClick={vendrePuffs} className="w-full bg-green-600 hover:bg-green-700 text-white py-3 rounded-lg font-medium">Confirmer</button>
          </div>
        </div>
      )}

      {showTransfert && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full">
            <div className="flex justify-between mb-4">
              <h3 className="text-2xl font-bold">Transfert</h3>
              <button onClick={() => {setShowTransfert(false); setTransfertDe(''); setTransfertGout(''); setTransfertQte(1);}}><X size={24} /></button>
            </div>
            <select value={transfertDe} onChange={(e) => {setTransfertDe(e.target.value); setTransfertGout('');}} className="w-full px-4 py-3 border-2 rounded-lg mb-4">
              <option value="">-- De --</option>
              <option value="Vadim">Vadim</option>
              <option value="Lilian">Lilian</option>
            </select>
            {transfertDe && (
              <>
                <select value={transfertGout} onChange={(e) => setTransfertGout(e.target.value)} className="w-full px-4 py-3 border-2 rounded-lg mb-4">
                  <option value="">-- Goût --</option>
                  {Object.entries(transfertDe === 'Vadim' ? data.stockVadim : data.stockLilian).map(([g, q]) => <option key={g} value={g}>{g} ({q})</option>)}
                </select>
                <input type="number" min="1" value={transfertQte} onChange={(e) => setTransfertQte(parseInt(e.target.value) || 1)} className="w-full px-4 py-3 border-2 rounded-lg mb-4" placeholder="Quantité" />
                <button onClick={transfererStock} className="w-full bg-orange-600 hover:bg-orange-700 text-white py-3 rounded-lg font-medium">
                  Transférer vers {transfertDe === 'Vadim' ? 'Lilian' : 'Vadim'}
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {showConfirmSuppr && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full">
            <h3 className="text-2xl font-bold text-gray-800 mb-4">Confirmer la suppression</h3>
            <p className="text-gray-600 mb-6">
              Voulez-vous vraiment supprimer cette action ? Les stocks et montants seront inversés.
            </p>
            <div className="flex gap-3">
              <button 
                onClick={() => {setShowConfirmSuppr(false); setActionASupprimer(null);}}
                className="flex-1 bg-gray-400 hover:bg-gray-500 text-white py-3 rounded-lg font-medium"
              >
                Annuler
              </button>
              <button 
                onClick={confirmerSuppression}
                className="flex-1 bg-red-600 hover:bg-red-700 text-white py-3 rounded-lg font-medium"
              >
                Supprimer
              </button>
            </div>
          </div>
        </div>
      )}

      {showGestionStock && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full">
            <div className="flex justify-between mb-4">
              <h3 className="text-2xl font-bold">Retirer du Stock</h3>
              <button onClick={() => {setShowGestionStock(false); setGestionPersonne(''); setGestionGout(''); setGestionQte(1);}}><X size={24} /></button>
            </div>
            <p className="text-gray-600 text-sm mb-4">Sans affecter le CA (perte, casse, don...)</p>
            <select value={gestionPersonne} onChange={(e) => {setGestionPersonne(e.target.value); setGestionGout('');}} className="w-full px-4 py-3 border-2 rounded-lg mb-4">
              <option value="">-- Personne --</option>
              <option value="Vadim">Vadim</option>
              <option value="Lilian">Lilian</option>
            </select>
            {gestionPersonne && (
              <>
                <select value={gestionGout} onChange={(e) => setGestionGout(e.target.value)} className="w-full px-4 py-3 border-2 rounded-lg mb-4">
                  <option value="">-- Goût --</option>
                  {Object.entries(gestionPersonne === 'Vadim' ? data.stockVadim : data.stockLilian).map(([g, q]) => <option key={g} value={g}>{g} ({q})</option>)}
                </select>
                <input type="number" min="1" value={gestionQte} onChange={(e) => setGestionQte(parseInt(e.target.value) || 1)} className="w-full px-4 py-3 border-2 rounded-lg mb-4" placeholder="Quantité" />
                <button onClick={retirerStock} className="w-full bg-red-600 hover:bg-red-700 text-white py-3 rounded-lg font-medium">
                  Retirer du Stock
                </button>
              </>
            )}
          </div>
        </div>
      )}

    </div>
  );
}