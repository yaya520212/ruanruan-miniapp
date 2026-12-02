import React,{useEffect,useState} from 'react';
export default function BackupStatus(){
  const api=window.__journalBackup;
  const [status,setStatus]=useState(()=>api?.status());
  useEffect(()=>api?.subscribe(()=>setStatus(api.status())),[api]);
  // Routine saving stays in the background; show only actionable exceptions.
  if(!status||(!status.conflicts&&!status.error))return null;
  const text=status.conflicts?'两份书页待核对':'已存本机 · 备份需重试';
  return <button className="journal-backup-status" onClick={()=>api.inspect()}>{text}</button>;
}
