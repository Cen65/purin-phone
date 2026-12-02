import { useState } from "react";
import ChatApp from "./ChatApp";
import { usePhoneStore } from "../../state/phoneStore";
import { useCharactersStore } from "../../state/charactersStore";
import { useSettingsStore } from "../../state/settingsStore";
import { AvatarView } from "../../core/avatars";
import { Icon } from "../../core/icons";
import "../../styles/kakao.css";

export default function KakaoApp() {
  const params=usePhoneStore(state=>state.params.kakaotalk) as {characterId?:string;groupId?:string}|undefined;
  const characters=useCharactersStore(state=>state.characters);
  const nickname=useSettingsStore(state=>state.persona.nickname)||"我";
  const [tab,setTab]=useState("chats");const [query,setQuery]=useState("");const [selected,select]=useState<string>();
  const role=characters.find(item=>item.id===selected);
  const open=usePhoneStore(state=>state.openApp);
  if(params?.characterId||params?.groupId)return <div className="kakao-app kakao-conversation"><ChatApp appId="kakaotalk"/></div>;
  return <div className="kakao-app"><div className="kt-content">{tab==="chats"?<ChatApp appId="kakaotalk"/>:tab==="friends"?<div className="kt-friends"><header><h1>Friends</h1><button aria-label="管理联系人" onClick={()=>open("contacts")}><Icon name="contacts" size={23}/></button></header><label className="message-search"><Icon name="search" size={18}/><input aria-label="搜索Kakao好友" placeholder="Search" value={query} onChange={e=>setQuery(e.target.value)}/></label><button className="kt-my-profile" onClick={()=>open("settings")}><AvatarView avatar="" size={52}/><strong>{nickname}</strong></button><div className="kt-section-label">Friends {characters.length}</div>{characters.filter(item=>(item.name+item.tagline).includes(query)).map(item=><button className="kt-friend" key={item.id} onClick={()=>select(item.id)}><AvatarView avatar={item.avatar} size={44}/><span><b>{item.name}</b><small>{item.tagline}</small></span></button>)}{query&&!characters.some(item=>(item.name+item.tagline).includes(query))&&<p className="kt-empty">没有找到好友</p>}</div>:<div className="kt-more"><h1>More</h1><div className="kt-account"><AvatarView avatar="" size={48}/><strong>{nickname}</strong></div><div className="kt-shortcuts"><button onClick={()=>open("contacts")}><Icon name="contacts" size={28}/>角色档案</button><button onClick={()=>open("settings")}><Icon name="settings" size={28}/>设置</button><button onClick={()=>usePhoneStore.getState().goHome()}><Icon name="home" size={28}/>回到桌面</button></div><p>与聊天共享同一会话和记忆</p></div>}</div><nav className="kt-nav">{([['friends','contacts','好友'],['chats','chat','聊天'],['more','settings','更多']] as const).map(([id,icon,label])=><button key={id} aria-label={label} aria-current={tab===id?"page":undefined} onClick={()=>setTab(id)}><Icon name={icon} size={23}/><small>{label}</small></button>)}</nav>{role&&<div className="kt-profile" role="dialog" aria-label="Kakao好友资料"><button aria-label="关闭好友资料" onClick={()=>select(undefined)}><Icon name="x" size={24}/></button><div><AvatarView avatar={role.avatar} size={88}/><h2>{role.name}</h2><p>{role.tagline}</p><button onClick={()=>{select(undefined);open("kakaotalk",{characterId:role.id});}}><Icon name="chat" size={24}/>开始聊天</button></div></div>}</div>;
}
