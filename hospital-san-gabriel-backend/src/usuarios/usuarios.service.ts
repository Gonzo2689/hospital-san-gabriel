import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Usuario } from './entities/usuario.entity.js';

@Injectable()
export class UsuariosService {
  constructor(@InjectRepository(Usuario) private repo: Repository<Usuario>) {}

  buscarPorEmail(email: string) {
    return this.repo.findOneBy({ email: email.trim().toLowerCase() });
  }

  buscarPorCi(ci: string) {
    return this.repo.findOneBy({ ci });
  }

  crear(datos: Partial<Usuario>) {
    return this.repo.save(this.repo.create(datos));
  }

  guardar(usuario: Usuario) {
    return this.repo.save(usuario);
  }

  contar() {
    return this.repo.count();
  }
}
