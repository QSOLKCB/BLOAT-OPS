// One bit per drive, independent of the current run and replay state.
import {OPERATIONS} from './game/operations.js';
export const INBOX='bloat-ops.memos.1';
export const FILES=[
  [
    ['Water bill','The cooling towers evaporated the annual budget at 09:14. Facilities has been instructed to recover it as a cloud service.'],
    ['Zero downtime','We stopped measuring downtime. In the six minutes since the change, uptime has reached a record high.'],
    ['Custodian’s note','I unplugged the empty rack. Eight hundred customers phoned to say their applications were faster. Please advise.']
  ],[
    ['Platform zero','The last service left yesterday with the brakes in a separate shipment. The release notes say they were optional.'],
    ['Change request','Three switches must be thrown in order. We used to have one switch, but Legal wanted a separation of duties.'],
    ['Delay certificate','Passengers affected by the cancellation may board any later train running the same version of the timetable.']
  ],[
    ['Performance review','The board voted to tie executive pay to productivity. The definition of productivity was then moved to a closed session.'],
    ['Parachute inventory','Thirty seats. One parachute. Procurement confirms that everyone was offered the opportunity to enter the draw.'],
    ['Farewell drinks','The CEO sends regrets. His departure was brought forward by an unforeseen increase in accountability.']
  ],[
    ['Parcel 601','The box contains the form required to open it. A second box containing an exemption has been returned to sender.'],
    ['Dispatch exception','Two parcels addressed to the same relay have been circling the sorting floor since March. Do not let them meet.'],
    ['Proof of delivery','The Postmaster insists he signed for his own resignation. We have a photograph of it leaning against a bin.']
  ],[
    ['Retention policy','Our oldest backup has celebrated its thirtieth birthday. The reader for it was recycled on its second.'],
    ['Thermostat','Please leave the blue pads on for three seconds each. Any longer and the audit team may regain consciousness.'],
    ['Last good copy','The restore worked. Unfortunately the archive predates the company, so the entire board has ceased to exist.']
  ],[
    ['Closing price','Shares fell when the company revealed it had a product. Investors had priced in a much leaner business model.'],
    ['Escrow receipt','Your exit pass is held in the private vault for your convenience. The vault is at the opposite end of the building.'],
    ['Final notice','They sold the lifts, the lights and the naming rights to the stairs. The street is still free. Run.']
  ]
];
const COUNT=FILES.length*3;
export function restoreInbox(stored,records){
  let bits=Number.isInteger(stored)&&stored>=0&&stored<2**COUNT?stored:0;
  // A special medal in the original campaign proves all three were found.
  for(let i=1;i<=FILES.length;i++)if(records[i]?.marks&2)bits|=7<<((i-1)*3);
  return bits;
}
export function fileDrives(bits,operation,mask){
  if(operation<1||operation>FILES.length)return bits;
  return bits|((mask&7)<<((operation-1)*3));
}
export function countFiles(bits){
  let total=0;
  for(let i=0;i<COUNT;i++)total+=(bits>>i)&1;
  return total;
}
export function displayInbox(bits,index){
  const op=OPERATIONS[index];
  const title=document.getElementById('folder');
  title.textContent='0'+(index+1)+'  /  '+op.name;
  title.style.color=op.accent;
  const items=FILES[index-1].map(([subject,message],i)=>{
    const found=bits&(1<<((index-1)*3+i));
    const entry=document.createElement('article'),label=document.createElement('strong'),body=document.createElement('p');
    label.textContent='0'+(i+1)+'   /   '+(found?subject.toUpperCase():'MISSING DRIVE');
    body.textContent=found?message:'Search '+op.names[i+1]+'.';
    entry.className=found?'found':'missing';
    entry.append(label,body);return entry;
  });
  document.getElementById('files').replaceChildren(...items);
}
