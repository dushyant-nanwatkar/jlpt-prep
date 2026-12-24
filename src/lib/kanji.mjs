// Browser / Node ES module. Keep one lazy request per data directory.
const pending = new Map()
export function loadKanji(base = '/data/kanji/') {
  const prefix = base.replace(/\/?$/, '/')
  if (!pending.has(prefix)) {
    const request = Promise.all(['explorer.json','kanji.tsv'].map(async name => {
      const response = await fetch(prefix + name)
      if (!response.ok) throw new Error(name + ' HTTP ' + response.status)
      return response.text()
    })).then(([index, rows]) => createKanji(JSON.parse(index), rows))
      .catch(error => { pending.delete(prefix); throw error })
    pending.set(prefix, request)
  }
  return pending.get(prefix)
}

export function createKanji(index, text) {
  if (index.version !== 2) throw new Error('Unexpected Explorer schema')
  const raw = new Map(), parsed = new Map()
  for (const line of text.split(/\r?\n/)) {
    if (!line) continue
    const tab = line.indexOf('\t'), c = line.slice(0,tab)
    if (tab < 1 || [...c].length !== 1 || raw.has(c)) throw new Error('Invalid or duplicate kanji row')
    raw.set(c,line.slice(tab+1))
  }
  function entry(c) {
    if (!raw.has(c)) return null
    if (!parsed.has(c)) {
      if (parsed.size >= 96) parsed.delete(parsed.keys().next().value)
      parsed.set(c, JSON.parse(raw.get(c)))
    }
    return parsed.get(c)
  }
  const characters = word => [...new Set([...word].filter(c => raw.has(c)))]
  const note = (word, reading = '') => index.words[word+'/'+reading] ?? (Object.hasOwn(index.words,word) ? index.words[word] : '')
  const folded = s => s.normalize('NFKC').toLowerCase().replaceAll('.','').replace(/[ァ-ヶ]/gu,c=>String.fromCodePoint(c.codePointAt(0)-96))
  const searchFields = index.summary.map(item => [item,folded([item.c,item.gloss,...item.on,...item.kun,...item.bases].join(' '))])
  function search(query='', level='All') {
    const q=folded(query.trim())
    return searchFields.filter(([item,key]) => (level==='All'||level===item.level) &&
      (key.includes(q)||q.includes(item.c))).map(([item])=>item)
      .sort((a,b)=>Number(b.c===q)-Number(a.c===q)||['N5','N4','N3','Extra'].indexOf(a.level)-['N5','N4','N3','Extra'].indexOf(b.level))
  }
  const summaries = new Map(index.summary.map(r => [r.c,r]))
  const on = c => summaries.get(c)?.on ?? entry(c)?.on ?? []
  const pools = new Map()
  for (const [base, members] of Object.entries(index.family)) {
    const groups = on(base).map(reading=>({reading,members:members.filter(c=>on(c).includes(reading))}))
      .filter(g=>g.members.length>=2)
    if (groups.length) pools.set(base, groups)
  }
  const bank = [...new Set([...pools.values()].flat().map(g=>g.reading))]
  function round(base='', random=Math.random) {
    function shuffle(list) {
      for (let i=list.length-1;i>0;i--) {
        const j=Math.floor(random()*(i+1))
        ;[list[i],list[j]]=[list[j],list[i]]
      }
      return list
    }
    const candidates=[]
    for (const [key, groups] of pools) {
      if (base && key!==base) continue
      for (const {reading,members} of groups)
        members.forEach((a,i)=>members.slice(i+1).forEach(b=>candidates.push({base:key,pair:[a,b],correct:reading})))
    }
    const result=[], seen=new Set()
    for (const q of shuffle(candidates)) {
      const key=q.pair.slice().sort().join('')
      if (seen.has(key)) continue
      seen.add(key)
      const wrong=shuffle(bank.filter(r=>!q.pair.every(c=>on(c).includes(r)))).slice(0,3)
      result.push({...q,choices:shuffle([q.correct,...wrong])})
      if (result.length===10) break
    }
    return result
  }
  return {index,entry,characters,note,search,round,practiceBases:[...pools.keys()],size:raw.size}
}
