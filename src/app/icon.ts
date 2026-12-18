import { Component, ElementRef, inject, input, effect } from '@angular/core';
import {
  createElement, House, Users, Car, KeyRound, ParkingSquare, DoorOpen, Package, LayoutGrid,
  Building2, UserRound, UserRoundCog, Bell, FileText, Megaphone, TriangleAlert, ShieldCheck,
  Settings, Menu, ChevronRight, ChevronLeft, ChevronDown, ArrowRight, Search, Plus, X, Download,
  Printer, RefreshCw, LogOut, Check, Eye, EyeOff, Clock3, History, Mail, Inbox, CircleAlert, LockKeyhole,
  CalendarDays, ListFilter, ArrowUpRight, ArrowLeft, MapPin, WifiOff
} from 'lucide';

const icons:Record<string,Parameters<typeof createElement>[0]>={
  inicio:LayoutGrid,torres:Building2,edificios:Building2,personal:UserRoundCog,unidades:House,
  residentes:Users,vehiculos:Car,espacios:ParkingSquare,visitas:KeyRound,ingresos:DoorOpen,
  encomiendas:Package,solicitudes:FileText,comunicados:Megaphone,incidentes:TriangleAlert,
  ajustes:Settings,perfil:UserRound,avisos:Bell,auditoria:History,
  Menu,ChevronRight,ChevronLeft,ChevronDown,ArrowRight,Search,Plus,X,Download,Printer,RefreshCw,
  LogOut,Check,Eye,EyeOff,Clock3,Mail,Inbox,CircleAlert,LockKeyhole,CalendarDays,ListFilter,
  ArrowUpRight,ArrowLeft,MapPin,ShieldCheck,WifiOff
};
@Component({selector:'nx-icon',template:'',host:{'aria-hidden':'true'}})
export class Icon {
  name=input.required<string>();
  private el=inject(ElementRef<HTMLElement>);
  constructor(){
    effect(()=>{
      const node=createElement(icons[this.name()]||House);
      node.setAttribute('width','1em');node.setAttribute('height','1em');
      node.setAttribute('stroke-width','1.85');
      this.el.nativeElement.replaceChildren(node);
    });
  }
}
