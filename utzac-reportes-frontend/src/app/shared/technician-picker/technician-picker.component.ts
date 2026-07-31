import { Component, OnInit, Input } from '@angular/core';
import { ModalController } from '@ionic/angular';
import { UsersService } from '../../service/users.service';
import { Technician } from '../../models/user.model';

@Component({
  selector: 'app-technician-picker',
  templateUrl: './technician-picker.component.html',
  styleUrls: ['./technician-picker.component.scss'],
  standalone: false,
})
export class TechnicianPickerComponent implements OnInit {

  // documentId del técnico actualmente asignado
  // (para marcarlo como seleccionado al abrir el modal)
  @Input() currentTechnicianDocumentId: string | null = null;

  technicians: Technician[] = [];
  isLoading = false;
  errorMessage: string | null = null;
  selectedDocumentId: string | null = null;

  constructor(
    private modalController: ModalController,
    private usersService: UsersService
  ) {}

  ngOnInit() {
    this.selectedDocumentId = this.currentTechnicianDocumentId;
    this.loadTechnicians();
  }

  loadTechnicians() {
    this.isLoading = true;
    this.errorMessage = null;

    this.usersService.getTechnicians().subscribe({
      next: (technicians) => {
        this.technicians = technicians;
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Error al cargar técnicos:', err);
        this.errorMessage = 'No se pudieron cargar los técnicos.';
        this.isLoading = false;
      },
    });
  }

  selectTechnician(documentId: string) {
    // Toggle: si ya está seleccionado, deselecciona
    this.selectedDocumentId =
      this.selectedDocumentId === documentId ? null : documentId;
  }

  isSelected(documentId: string): boolean {
    return this.selectedDocumentId === documentId;
  }

  assign() {
    if (!this.selectedDocumentId) return;
    // Devuelve el documentId al componente padre
    this.modalController.dismiss({
      technicianDocumentId: this.selectedDocumentId,
    });
  }

  cancel() {
    this.modalController.dismiss(null);
  }
}