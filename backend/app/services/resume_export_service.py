import base64
import html
import io
from typing import Any, Dict, List, Optional

from docx import Document
from docx.shared import Inches, Pt, RGBColor
from PIL import Image as PILImage
from reportlab.lib import colors
from reportlab.lib.pagesizes import LETTER
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.platypus import (
    HRFlowable,
    Image as RLImage,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)


def _esc(val: Any) -> str:
    return html.escape(str(val or "").strip())


def _safe_filename(name: str, ext: str) -> str:
    cleaned = "".join(ch if ch.isalnum() or ch in ("-", "_") else "_" for ch in (name or "Resume").strip())
    cleaned = "_".join(part for part in cleaned.split("_") if part) or "Resume"
    return f"{cleaned}_Resume.{ext}"


def _decode_data_url_image(data_url: Optional[str]) -> Optional[bytes]:
    if not data_url or not isinstance(data_url, str) or "base64," not in data_url:
        return None
    try:
        encoded = data_url.split("base64,", 1)[1]
        raw = base64.b64decode(encoded)
        im = PILImage.open(io.BytesIO(raw)).convert("RGB")
        im.thumbnail((220, 220))
        out = io.BytesIO()
        im.save(out, format="PNG")
        return out.getvalue()
    except Exception:
        return None


def build_resume_pdf_bytes(data: Dict[str, Any]) -> tuple[bytes, str]:
    buf = io.BytesIO()
    doc = SimpleDocTemplate(
        buf,
        pagesize=LETTER,
        leftMargin=0.6 * inch,
        rightMargin=0.6 * inch,
        topMargin=0.55 * inch,
        bottomMargin=0.55 * inch,
        title=f"{data.get('fullName') or 'Candidate'} - Resume",
    )

    styles = getSampleStyleSheet()
    name_style = ParagraphStyle(
        "ResumeName",
        parent=styles["Heading1"],
        fontName="Helvetica-Bold",
        fontSize=20,
        leading=24,
        textColor=colors.HexColor("#0F172A"),
        spaceAfter=2,
    )
    role_style = ParagraphStyle(
        "ResumeRole",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=10.5,
        leading=14,
        textColor=colors.HexColor("#6D28D9"),
        spaceAfter=4,
    )
    contact_style = ParagraphStyle(
        "ResumeContact",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=9,
        leading=12,
        textColor=colors.HexColor("#475569"),
    )
    section_style = ParagraphStyle(
        "SectionTitle",
        parent=styles["Heading2"],
        fontName="Helvetica-Bold",
        fontSize=10,
        leading=13,
        textColor=colors.HexColor("#1E293B"),
        spaceBefore=10,
        spaceAfter=3,
    )
    body_style = ParagraphStyle(
        "ResumeBody",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=9.5,
        leading=13.5,
        textColor=colors.HexColor("#1E293B"),
        spaceAfter=3,
    )
    subhead_style = ParagraphStyle(
        "ResumeSubhead",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=9.8,
        leading=13,
        textColor=colors.HexColor("#0F172A"),
        spaceBefore=4,
        spaceAfter=2,
    )
    bullet_style = ParagraphStyle(
        "ResumeBullet",
        parent=body_style,
        leftIndent=12,
        firstLineIndent=-8,
        spaceAfter=2,
    )

    story: List[Any] = []
    full_name = (data.get("fullName") or "Candidate Name").strip()
    target_role = (data.get("targetRole") or "").strip()

    contact_parts = [
        p.strip()
        for p in [
            data.get("email"),
            data.get("phone"),
            data.get("location"),
            data.get("linkedin"),
            data.get("github"),
            data.get("website"),
        ]
        if p and str(p).strip()
    ]

    header_left = [Paragraph(_esc(full_name), name_style)]
    if target_role:
        header_left.append(Paragraph(_esc(target_role.upper()), role_style))
    if contact_parts:
        header_left.append(Paragraph(_esc("  |  ".join(contact_parts)), contact_style))

    photo_bytes = _decode_data_url_image(data.get("photoUrl"))
    if photo_bytes:
        img = RLImage(io.BytesIO(photo_bytes), width=0.85 * inch, height=0.85 * inch)
        header_tbl = Table([[header_left, img]], colWidths=[6.2 * inch, 1.0 * inch])
        header_tbl.setStyle(
            TableStyle([
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("ALIGN", (1, 0), (1, 0), "RIGHT"),
                ("LEFTPADDING", (0, 0), (-1, -1), 0),
                ("RIGHTPADDING", (0, 0), (-1, -1), 0),
                ("TOPPADDING", (0, 0), (-1, -1), 0),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 0),
            ])
        )
        story.append(header_tbl)
    else:
        story.extend(header_left)

    story.append(Spacer(1, 6))
    story.append(HRFlowable(width="100%", thickness=1.5, color=colors.HexColor("#1E293B")))

    summary = (data.get("summary") or "").strip()
    if summary:
        story.append(Paragraph("PROFESSIONAL SUMMARY", section_style))
        story.append(HRFlowable(width="100%", thickness=0.5, color=colors.HexColor("#CBD5E1")))
        story.append(Spacer(1, 3))
        story.append(Paragraph(_esc(summary), body_style))

    skills = data.get("skills") or {}
    skill_rows = [
        ("Languages", skills.get("languages")),
        ("Frameworks & Libraries", skills.get("mlFrameworks")),
        ("Tools, Cloud & DevOps", skills.get("toolsOps")),
        ("Soft Skills", skills.get("softSkills")),
    ]
    non_empty_skills = [(k, str(v).strip()) for k, v in skill_rows if v and str(v).strip()]
    if non_empty_skills:
        story.append(Paragraph("CORE TECHNICAL SKILLS", section_style))
        story.append(HRFlowable(width="100%", thickness=0.5, color=colors.HexColor("#CBD5E1")))
        story.append(Spacer(1, 3))
        for label, val in non_empty_skills:
            story.append(Paragraph(f"<b>{_esc(label)}:</b> {_esc(val)}", body_style))

    experiences = [e for e in (data.get("experiences") or []) if (e.get("title") or e.get("company") or any(e.get("bullets") or []))]
    if experiences:
        story.append(Paragraph("PROFESSIONAL EXPERIENCE", section_style))
        story.append(HRFlowable(width="100%", thickness=0.5, color=colors.HexColor("#CBD5E1")))
        story.append(Spacer(1, 2))
        for exp in experiences:
            title = (exp.get("title") or "").strip()
            comp = (exp.get("company") or "").strip()
            dates = " - ".join(p for p in [(exp.get("startDate") or "").strip(), (exp.get("endDate") or "").strip()] if p)
            loc = (exp.get("location") or "").strip()
            headline = " — ".join(p for p in [title, comp] if p) or "Experience"
            meta_right = " | ".join(p for p in [dates, loc] if p)
            line = f"{_esc(headline)}  <font color='#64748B' size='8.5'>({_esc(meta_right)})</font>" if meta_right else _esc(headline)
            story.append(Paragraph(line, subhead_style))
            for b in exp.get("bullets") or []:
                b_clean = str(b or "").strip()
                if b_clean:
                    story.append(Paragraph(f"&bull; {_esc(b_clean)}", bullet_style))

    projects = [p for p in (data.get("projects") or []) if (p.get("title") or p.get("description"))]
    if projects:
        story.append(Paragraph("PROJECTS", section_style))
        story.append(HRFlowable(width="100%", thickness=0.5, color=colors.HexColor("#CBD5E1")))
        story.append(Spacer(1, 2))
        for proj in projects:
            p_title = (proj.get("title") or "Project").strip()
            p_stack = (proj.get("techStack") or "").strip()
            p_line = f"{_esc(p_title)} <font color='#64748B' size='8.5'>({_esc(p_stack)})</font>" if p_stack else _esc(p_title)
            story.append(Paragraph(p_line, subhead_style))
            desc = (proj.get("description") or "").strip()
            if desc:
                story.append(Paragraph(f"&bull; {_esc(desc)}", bullet_style))

    edu = data.get("education") or {}
    if (edu.get("degree") or "").strip() or (edu.get("institution") or "").strip():
        story.append(Paragraph("EDUCATION", section_style))
        story.append(HRFlowable(width="100%", thickness=0.5, color=colors.HexColor("#CBD5E1")))
        story.append(Spacer(1, 3))
        deg = (edu.get("degree") or "").strip()
        inst = (edu.get("institution") or "").strip()
        yr = (edu.get("graduationYear") or "").strip()
        gpa = (edu.get("gpa") or "").strip()
        edu_text = " — ".join(p for p in [deg, inst] if p)
        if yr:
            edu_text += f" ({yr})"
        if gpa:
            edu_text += f" | GPA: {gpa}"
        story.append(Paragraph(_esc(edu_text), body_style))

    certs = [c for c in (data.get("certifications") or []) if (c.get("name") or "").strip()]
    if certs:
        story.append(Paragraph("CERTIFICATIONS", section_style))
        story.append(HRFlowable(width="100%", thickness=0.5, color=colors.HexColor("#CBD5E1")))
        story.append(Spacer(1, 3))
        for cert in certs:
            c_name = (cert.get("name") or "").strip()
            c_issuer = (cert.get("issuer") or "").strip()
            c_year = (cert.get("year") or "").strip()
            c_line = c_name + (f" — {c_issuer}" if c_issuer else "") + (f" ({c_year})" if c_year else "")
            story.append(Paragraph(f"&bull; {_esc(c_line)}", bullet_style))

    doc.build(story)
    return buf.getvalue(), _safe_filename(full_name, "pdf")


def build_resume_docx_bytes(data: Dict[str, Any]) -> tuple[bytes, str]:
    doc = Document()
    for section in doc.sections:
        section.top_margin = Inches(0.55)
        section.bottom_margin = Inches(0.55)
        section.left_margin = Inches(0.65)
        section.right_margin = Inches(0.65)

    full_name = (data.get("fullName") or "Candidate Name").strip()
    target_role = (data.get("targetRole") or "").strip()

    p_name = doc.add_paragraph()
    p_name.paragraph_format.space_after = Pt(2)
    run_name = p_name.add_run(full_name)
    run_name.bold = True
    run_name.font.size = Pt(20)
    run_name.font.color.rgb = RGBColor(15, 23, 42)

    if target_role:
        p_role = doc.add_paragraph()
        p_role.paragraph_format.space_after = Pt(2)
        run_role = p_role.add_run(target_role.upper())
        run_role.bold = True
        run_role.font.size = Pt(11)
        run_role.font.color.rgb = RGBColor(109, 40, 217)

    contact_parts = [
        str(p).strip()
        for p in [data.get("email"), data.get("phone"), data.get("location"), data.get("linkedin"), data.get("github"), data.get("website")]
        if p and str(p).strip()
    ]
    if contact_parts:
        p_contact = doc.add_paragraph(" | ".join(contact_parts))
        p_contact.paragraph_format.space_after = Pt(8)
        for r in p_contact.runs:
            r.font.size = Pt(9.5)
            r.font.color.rgb = RGBColor(71, 85, 105)

    def add_section_header(title: str):
        p = doc.add_paragraph()
        p.paragraph_format.space_before = Pt(8)
        p.paragraph_format.space_after = Pt(3)
        r = p.add_run(title)
        r.bold = True
        r.font.size = Pt(11)
        r.font.color.rgb = RGBColor(30, 41, 59)

    summary = (data.get("summary") or "").strip()
    if summary:
        add_section_header("PROFESSIONAL SUMMARY")
        p = doc.add_paragraph(summary)
        p.paragraph_format.space_after = Pt(4)

    skills = data.get("skills") or {}
    skill_rows = [
        ("Languages", skills.get("languages")),
        ("Frameworks & Libraries", skills.get("mlFrameworks")),
        ("Tools, Cloud & DevOps", skills.get("toolsOps")),
        ("Soft Skills", skills.get("softSkills")),
    ]
    non_empty_skills = [(k, str(v).strip()) for k, v in skill_rows if v and str(v).strip()]
    if non_empty_skills:
        add_section_header("CORE TECHNICAL SKILLS")
        for label, val in non_empty_skills:
            p = doc.add_paragraph()
            p.paragraph_format.space_after = Pt(2)
            r_lbl = p.add_run(f"{label}: ")
            r_lbl.bold = True
            p.add_run(val)

    experiences = [e for e in (data.get("experiences") or []) if (e.get("title") or e.get("company") or any(e.get("bullets") or []))]
    if experiences:
        add_section_header("PROFESSIONAL EXPERIENCE")
        for exp in experiences:
            title = (exp.get("title") or "").strip()
            comp = (exp.get("company") or "").strip()
            dates = " - ".join(p for p in [(exp.get("startDate") or "").strip(), (exp.get("endDate") or "").strip()] if p)
            loc = (exp.get("location") or "").strip()
            p = doc.add_paragraph()
            p.paragraph_format.space_before = Pt(4)
            p.paragraph_format.space_after = Pt(2)
            r = p.add_run(" — ".join(x for x in [title, comp] if x) or "Experience")
            r.bold = True
            meta = " | ".join(x for x in [dates, loc] if x)
            if meta:
                r_m = p.add_run(f" ({meta})")
                r_m.font.color.rgb = RGBColor(100, 116, 139)
            for b in exp.get("bullets") or []:
                b_clean = str(b or "").strip()
                if b_clean:
                    doc.add_paragraph(b_clean, style="List Bullet")

    projects = [p for p in (data.get("projects") or []) if (p.get("title") or p.get("description"))]
    if projects:
        add_section_header("PROJECTS")
        for proj in projects:
            p = doc.add_paragraph()
            p.paragraph_format.space_before = Pt(4)
            p.paragraph_format.space_after = Pt(2)
            r = p.add_run((proj.get("title") or "Project").strip())
            r.bold = True
            if (proj.get("techStack") or "").strip():
                p.add_run(f" ({proj['techStack'].strip()})")
            if (proj.get("description") or "").strip():
                doc.add_paragraph(proj["description"].strip(), style="List Bullet")

    edu = data.get("education") or {}
    if (edu.get("degree") or "").strip() or (edu.get("institution") or "").strip():
        add_section_header("EDUCATION")
        parts = [p for p in [(edu.get("degree") or "").strip(), (edu.get("institution") or "").strip()] if p]
        line = " — ".join(parts)
        if (edu.get("graduationYear") or "").strip():
            line += f" ({edu['graduationYear'].strip()})"
        if (edu.get("gpa") or "").strip():
            line += f" | GPA: {edu['gpa'].strip()}"
        doc.add_paragraph(line)

    out = io.BytesIO()
    doc.save(out)
    return out.getvalue(), _safe_filename(full_name, "docx")
