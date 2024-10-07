import { Column, Entity, PrimaryGeneratedColumn } from "typeorm";
import { BaseEntity } from "src/entity-base/base.entity";

@Entity({name: "approch"})
export class Approch extends BaseEntity {

    @Column({name: "name"})
    name: string;

    @Column({name: "tone"})
    tone: string;

    @Column({name: "language"})
    language: string;

    @Column({name: "formality"})
    formality: string;

    @Column({name: "word_choice"})
    wordChoice: string;
}

