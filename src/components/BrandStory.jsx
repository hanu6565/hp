import React from 'react';
import NurukJourney from './NurukJourney.jsx';
import SauceSelector from './SauceSelector.jsx';
import MenuGallery from './MenuGallery.jsx';
import FranchiseDraft from './FranchiseDraft.jsx';
import StoreExplorer from './StoreExplorer.jsx';
export function NurukStory(props){return <NurukJourney {...props}/>}
export function SauceStory(props){return <SauceSelector {...props}/>}
export function MenuStory(props){return <MenuGallery {...props}/>}
export function FranchiseStory(props){return <FranchiseDraft {...props}/>}
export function StoreStory(props){return <StoreExplorer {...props}/>}
