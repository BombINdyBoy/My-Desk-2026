from datetime import date
from pathlib import Path

from docx import Document
from docx.enum.section import WD_SECTION
from docx.enum.table import WD_CELL_VERTICAL_ALIGNMENT, WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Inches, Pt, RGBColor


OUT = Path(__file__).with_name("MyDesk_Status_and_Roadmap_2026-08-20.docx")
BLUE = "2E74B5"
DARK_BLUE = "1F4D78"
LIGHT_BLUE = "E8EEF5"
LIGHT_GRAY = "F2F4F7"
MUTED = "666666"


def set_cell_shading(cell, fill):
    tc_pr = cell._tc.get_or_add_tcPr()
    shd = tc_pr.find(qn("w:shd"))
    if shd is None:
        shd = OxmlElement("w:shd")
        tc_pr.append(shd)
    shd.set(qn("w:fill"), fill)


def set_cell_margins(cell, top=80, start=120, bottom=80, end=120):
    tc = cell._tc
    tc_pr = tc.get_or_add_tcPr()
    tc_mar = tc_pr.first_child_found_in("w:tcMar")
    if tc_mar is None:
        tc_mar = OxmlElement("w:tcMar")
        tc_pr.append(tc_mar)
    for margin, value in (("top", top), ("start", start), ("bottom", bottom), ("end", end)):
        node = tc_mar.find(qn(f"w:{margin}"))
        if node is None:
            node = OxmlElement(f"w:{margin}")
            tc_mar.append(node)
        node.set(qn("w:w"), str(value))
        node.set(qn("w:type"), "dxa")


def set_table_geometry(table, widths):
    table.alignment = WD_TABLE_ALIGNMENT.LEFT
    table.autofit = False
    total = sum(widths)
    tbl_pr = table._tbl.tblPr
    tbl_w = tbl_pr.find(qn("w:tblW"))
    if tbl_w is None:
        tbl_w = OxmlElement("w:tblW")
        tbl_pr.append(tbl_w)
    tbl_w.set(qn("w:w"), str(total))
    tbl_w.set(qn("w:type"), "dxa")
    tbl_ind = tbl_pr.find(qn("w:tblInd"))
    if tbl_ind is None:
        tbl_ind = OxmlElement("w:tblInd")
        tbl_pr.append(tbl_ind)
    tbl_ind.set(qn("w:w"), "120")
    tbl_ind.set(qn("w:type"), "dxa")
    grid = table._tbl.tblGrid
    for child in list(grid):
        grid.remove(child)
    for width in widths:
        col = OxmlElement("w:gridCol")
        col.set(qn("w:w"), str(width))
        grid.append(col)
    for row in table.rows:
        for idx, cell in enumerate(row.cells):
            cell.width = Inches(widths[idx] / 1440)
            cell.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
            set_cell_margins(cell)
            tc_pr = cell._tc.get_or_add_tcPr()
            tc_w = tc_pr.find(qn("w:tcW"))
            if tc_w is None:
                tc_w = OxmlElement("w:tcW")
                tc_pr.append(tc_w)
            tc_w.set(qn("w:w"), str(widths[idx]))
            tc_w.set(qn("w:type"), "dxa")


def set_font(run, size=11, bold=False, color=None):
    run.font.name = "Calibri"
    run._element.get_or_add_rPr().rFonts.set(qn("w:ascii"), "Calibri")
    run._element.get_or_add_rPr().rFonts.set(qn("w:hAnsi"), "Calibri")
    run.font.size = Pt(size)
    run.bold = bold
    if color:
        run.font.color.rgb = RGBColor.from_string(color)


def style_paragraph(paragraph, before=0, after=6, line=1.25):
    fmt = paragraph.paragraph_format
    fmt.space_before = Pt(before)
    fmt.space_after = Pt(after)
    fmt.line_spacing = line


def add_bullet(doc, text, level=0):
    p = doc.add_paragraph(style="List Bullet" if level == 0 else "List Bullet 2")
    style_paragraph(p, after=4, line=1.25)
    run = p.add_run(text)
    set_font(run)
    return p


def add_numbered(doc, text):
    p = doc.add_paragraph(style="List Number")
    style_paragraph(p, after=4, line=1.25)
    run = p.add_run(text)
    set_font(run)
    return p


def add_heading(doc, text, level=1):
    p = doc.add_paragraph(style=f"Heading {level}")
    run = p.add_run(text)
    set_font(run, {1: 16, 2: 13, 3: 12}[level], True, BLUE if level < 3 else DARK_BLUE)
    return p


def add_body(doc, text, bold_prefix=None):
    p = doc.add_paragraph()
    style_paragraph(p)
    if bold_prefix and text.startswith(bold_prefix):
        r1 = p.add_run(bold_prefix)
        set_font(r1, bold=True)
        r2 = p.add_run(text[len(bold_prefix):])
        set_font(r2)
    else:
        r = p.add_run(text)
        set_font(r)
    return p


def add_status_table(doc):
    table = doc.add_table(rows=1, cols=3)
    set_table_geometry(table, [2250, 4400, 2710])
    headers = ["ส่วนงาน", "สถานะวันนี้", "หมายเหตุ"]
    for cell, label in zip(table.rows[0].cells, headers):
        set_cell_shading(cell, LIGHT_BLUE)
        p = cell.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.LEFT
        r = p.add_run(label)
        set_font(r, bold=True, color=DARK_BLUE)
    rows = [
        ("ปฏิทิน / Modal", "ทำแล้วระดับโค้ด", "ใช้วันที่เลือกจริง, Start/End แบบ local, Active/Inactive"),
        ("Multi-function", "ทำแล้วระดับโค้ด", "Event + Goal + Finance ในรายการเดียว"),
        ("Challenge", "ทำแล้วระดับโค้ด", "รายการย่อยต่อคน/วันและการ์ดรวมยอด"),
        ("Custom Category", "ทำแล้วระดับโค้ด", "สร้างทันทีและนำกลับมาใช้ซ้ำได้"),
        ("Filter / Dashboard", "เชื่อมแล้วระดับโค้ด", "Calendar, Filter Panel และ Home ใช้ shared filters"),
        ("ครอบครัว / สิทธิ์", "เริ่มทำแล้ว", "ผูก Login กับโปรไฟล์; ต้องทดสอบและตัดสินใจ persistence"),
        ("คำสั่งไทย", "มี parser + service", "ยังไม่มีหน้าทดสอบและยังไม่ต่อ LINE webhook"),
        ("Electron / Build", "ผ่าน", "tsc, Vite, main/preload และ Windows installer ผ่าน"),
    ]
    for row in rows:
        cells = table.add_row().cells
        for idx, value in enumerate(row):
            if idx == 0:
                set_cell_shading(cells[idx], LIGHT_GRAY)
            p = cells[idx].paragraphs[0]
            style_paragraph(p, after=0, line=1.15)
            r = p.add_run(value)
            set_font(r, bold=(idx == 0))
    doc.add_paragraph()


def add_roadmap_table(doc):
    table = doc.add_table(rows=1, cols=4)
    set_table_geometry(table, [1350, 2200, 3600, 2210])
    for cell, label in zip(table.rows[0].cells, ["ระยะ", "เป้าหมาย", "งานหลัก", "เกณฑ์จบ"]):
        set_cell_shading(cell, LIGHT_BLUE)
        p = cell.paragraphs[0]
        r = p.add_run(label)
        set_font(r, bold=True, color=DARK_BLUE)
    roadmap = [
        ("P0", "ปิดงานรอบแรก", "ทดสอบ manual flow ของปฏิทิน, modal, custom category, challenge และ filter; ตรวจข้อมูลเก่าหลัง migration", "ผ่าน acceptance checklist หลักโดยไม่เกิดวันเลื่อนหรือข้อมูลหาย"),
        ("P1", "Family Beta", "ทำ profile binding ให้ persist ใน Electron, ตรวจ creator/member/child permissions, เพิ่ม validation และแก้ไข entry รายคน", "สมาชิกเห็นเฉพาะ event ที่ได้รับสิทธิ์ และยอดรายคน/ยอดรวมถูกต้อง"),
        ("P2", "Thai Command Lab", "เพิ่มหน้าทดสอบคำสั่ง, ชุดตัวอย่างภาษาไทยสั้น/ห้วน, confidence, missing fields และ audit log", "คำสั่งสร้างงาน/นัดหมาย/ออม/สรุปยอดแยก intent ได้สม่ำเสมอ"),
        ("P3", "LINE Pilot", "สร้าง adapter สำหรับ LINE Messaging API, webhook ที่ปลอดภัย, account linking, rate limit และ error reply", "ส่งข้อความสั้นจาก LINE แล้วได้ผลลัพธ์กลับโดยไม่เปิดสิทธิ์เกินจำเป็น"),
        ("P4", "Cloud / Product", "ประเมิน Supabase, RLS, backup/export, multi-device และ observability ก่อนเปิดผู้ใช้ภายนอก", "มีต้นทุนต่อผู้ใช้, quota, recovery และ privacy policy ที่รับได้"),
        ("P5", "Social Hub", "ค่อยพิจารณารวม social feeds/notifications เมื่อแกน MyDesk ครอบครัวเสถียร", "ไม่ทำให้ dashboard หลักรกและไม่เพิ่มภาระดูแลโดยไม่จำเป็น"),
    ]
    for row in roadmap:
        cells = table.add_row().cells
        for idx, value in enumerate(row):
            if idx == 0:
                set_cell_shading(cells[idx], LIGHT_GRAY)
            p = cells[idx].paragraphs[0]
            style_paragraph(p, after=0, line=1.15)
            r = p.add_run(value)
            set_font(r, bold=(idx == 0))
    doc.add_paragraph()


def build():
    doc = Document()
    section = doc.sections[0]
    section.page_width = Inches(8.5)
    section.page_height = Inches(11)
    section.top_margin = Inches(1)
    section.bottom_margin = Inches(1)
    section.left_margin = Inches(1)
    section.right_margin = Inches(1)
    section.header_distance = Inches(0.492)
    section.footer_distance = Inches(0.492)

    styles = doc.styles
    normal = styles["Normal"]
    normal.font.name = "Calibri"
    normal._element.rPr.rFonts.set(qn("w:ascii"), "Calibri")
    normal._element.rPr.rFonts.set(qn("w:hAnsi"), "Calibri")
    normal.font.size = Pt(11)
    normal.paragraph_format.space_after = Pt(6)
    normal.paragraph_format.line_spacing = 1.25
    for level, size, color, before, after in [(1, 16, BLUE, 18, 10), (2, 13, BLUE, 14, 7), (3, 12, DARK_BLUE, 10, 5)]:
        style = styles[f"Heading {level}"]
        style.font.name = "Calibri"
        style._element.rPr.rFonts.set(qn("w:ascii"), "Calibri")
        style._element.rPr.rFonts.set(qn("w:hAnsi"), "Calibri")
        style.font.size = Pt(size)
        style.font.bold = True
        style.font.color.rgb = RGBColor.from_string(color)
        style.paragraph_format.space_before = Pt(before)
        style.paragraph_format.space_after = Pt(after)
        style.paragraph_format.line_spacing = 1.25

    footer = section.footer.paragraphs[0]
    footer.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    fr = footer.add_run("MyDesk | สถานะและ Roadmap | 20 สิงหาคม 2569")
    set_font(fr, 9, color=MUTED)

    title = doc.add_paragraph()
    title.alignment = WD_ALIGN_PARAGRAPH.LEFT
    style_paragraph(title, after=3, line=1.0)
    r = title.add_run("MyDesk")
    set_font(r, 26, True, DARK_BLUE)
    subtitle = doc.add_paragraph()
    style_paragraph(subtitle, after=12, line=1.15)
    r = subtitle.add_run("สรุปสถานะงานและ Roadmap สำหรับพัฒนาต่อ")
    set_font(r, 14, False, BLUE)

    meta = doc.add_paragraph()
    style_paragraph(meta, after=12, line=1.15)
    r = meta.add_run("อัปเดต ณ วันที่ 20 สิงหาคม 2569 | ขอบเขต: MyDesk สำหรับใช้งานจริงภายในครอบครัว")
    set_font(r, 10, False, MUTED)

    add_body(doc, "บทสรุป: รอบนี้แกน Active Event, Challenge, Multi-function, Custom Category, shared filters และชั้นคำสั่งภาษาไทยถูกวางไว้ในโค้ดแล้ว และ build เป็น Windows installer ผ่านเรียบร้อย งานที่เหลือเป็นการทดสอบการใช้งานจริง, เก็บ edge cases และตัดสินใจเรื่อง persistence/LINE/Supabase ในระยะถัดไป")

    add_heading(doc, "1. สถานะรวม", 1)
    add_status_table(doc)

    add_heading(doc, "2. สิ่งที่ทำแล้วในรอบนี้", 1)
    add_heading(doc, "2.1 Active Event และการเลือกวัน", 2)
    add_bullet(doc, "เลือกวันต่อเนื่องหรือไม่ต่อเนื่องจาก Month View แล้วส่ง selected dates, Start/End และ activeDates เข้า Record Form")
    add_bullet(doc, "ใช้ local date format ลดปัญหาวันเลื่อนจาก toISOString() และตั้งค่า allDay เมื่อสร้างจากช่วงวันที่")
    add_bullet(doc, "วันภายในกรอบ Start/End ที่ไม่ได้เลือกจะแสดงเป็น Inactive; การปิดวันจะไม่ตัดกรอบ Start/End")
    add_bullet(doc, "Action Choice รองรับพิชิตเป้าหมาย, เพิ่มรายการ, ปรับตาราง รวมถึงแก้ไข/ลบเฉพาะผู้สร้าง")

    add_heading(doc, "2.2 Multi-function, Goal และ Finance", 2)
    add_bullet(doc, "หนึ่งรายการเปิดหลายโมดูลได้ เช่น Event + Goal + Finance โดย category หลักยังคงเป็นประเภทหลักของรายการ")
    add_bullet(doc, "สร้าง Active Challenge แบบ currency, number หรือ boolean พร้อม targetValue, unit และ aggregation mode")
    add_bullet(doc, "เก็บ challenge entry แยก event + ผู้ใช้งาน + วัน และรวมยอดซ้ำของคนเดิมในวันเดิมเป็นรายการเดียวที่แก้ไขได้")
    add_bullet(doc, "การ์ดแสดงยอดรายคน, ยอดรวม, target และเปอร์เซ็นต์ เช่น 2,500 / 12,000 = 20.83%")

    add_heading(doc, "2.3 ครอบครัวและการกรองข้อมูล", 2)
    add_bullet(doc, "เพิ่ม participantIds และการผูก Login กับ profileId เพื่อแยก ผม / แฟน / ลูก")
    add_bullet(doc, "Filter Panel ใช้ shared store เดียวกับ Calendar และ Home Dashboard: วันที่, ผู้ใช้งาน, function, custom category, finance-only, วันหยุด, นัดหมายซ้อน และค้นหา")
    add_bullet(doc, "Challenge entries ถูกกรองตามผู้ใช้งานและช่วงวันที่ ทำให้ยอดรายคนและยอดรวมเปลี่ยนตาม filter")

    add_heading(doc, "2.4 Custom Category และคำสั่งภาษาไทย", 2)
    add_bullet(doc, "สร้างประเภทใหม่จาก modal ได้ทันที เช่น ทริปท่องเที่ยว พร้อม icon/color และเลือกใช้ซ้ำในรายการต่อไป")
    add_bullet(doc, "มี Thai command parser และ assistant service สำหรับคำสั่งสร้างงาน, สร้างนัดหมาย, บันทึกออม, สรุปยอด และรายการวันนี้")
    add_bullet(doc, "ยังไม่เชื่อม LINE webhook; service ถูกแยกไว้เป็นจุดต่อ adapter เพื่อให้ทดสอบภาษาไทยก่อนโดยไม่ผูกระบบภายนอก")

    add_heading(doc, "3. ผลการตรวจสอบวันนี้", 1)
    add_bullet(doc, "npx tsc --noEmit: ผ่าน")
    add_bullet(doc, "npm run build: ผ่านทั้ง TypeScript, Vite renderer, Electron main/preload และ electron-builder")
    add_bullet(doc, "สร้าง Windows installer ได้ที่ release/MyDesk Setup 1.0.0.exe; electron-builder แจ้งเพียงว่าใช้ default Electron icon")
    add_bullet(doc, "ยังไม่ได้ทำ manual acceptance test ในหน้าจอจริงครบทุกข้อ จึงยังไม่ควรสรุปว่า family beta พร้อมใช้งานโดยไม่ต้องตรวจเพิ่ม")

    add_heading(doc, "4. สิ่งที่ยังไม่เสร็จหรือควรตรวจต่อ", 1)
    add_bullet(doc, "ทดสอบจริง: เลือก 3–26 สิงหาคม, เลือกแบบไม่ต่อเนื่อง, ปิดวัน, เปิด modal, สร้าง category, บันทึก ผม/แฟน และตรวจ 20.83%")
    add_bullet(doc, "ตรวจ profile binding ใน Electron: ตอนนี้ mapping ฝั่ง renderer ใช้ local storage; ควรตัดสินใจว่าจะย้ายไป settings table หรือทำ auth profile table")
    add_bullet(doc, "ตรวจ permission ให้ครบกรณี creator, participant และลูกที่ไม่อยู่ใน participantIds รวมถึงป้องกันการแก้โครงสร้างผ่านทุกทางเข้า")
    add_bullet(doc, "เพิ่มหน้าทดสอบคำสั่งภาษาไทยและชุด test corpus เพื่อวัด intent, จำนวนเงิน, วันที่, ผู้ใช้งาน และคำที่ขาด")
    add_bullet(doc, "ตรวจรายการเก่าที่ไม่มี activeDates/modules และทดสอบ migration บน database สำเนา ก่อนใช้กับข้อมูลจริง")

    add_heading(doc, "5. Roadmap ที่เหลือ", 1)
    add_roadmap_table(doc)

    add_heading(doc, "6. เรื่องที่ตั้งใจเลื่อนไปตัดสินใจท้ายสุด", 1)
    add_bullet(doc, "LINE จะยังไม่ถูกตัดออก แต่จะเริ่มหลัง command service ผ่านการทดสอบภาษาไทยใน MyDesk ก่อน เพื่อให้รู้รูปแบบคำสั่งที่คนในบ้านใช้จริง")
    add_bullet(doc, "Supabase ยังไม่จำเป็นต่อการปิดงานรอบแรก; ค่อยตัดสินใจเมื่อมีความต้องการ cloud sync, multi-device หรือผู้ใช้นอกครอบครัว")
    add_bullet(doc, "การรวม Social ทุก platform เป็นแนวคิดต่อยอด ไม่ใช่ dependency ของ MyDesk family core")
    add_bullet(doc, "การทำ My เลขาเป็น product แยก จะใช้ข้อมูลจากการทดลอง MyDesk/LINE เป็นหลักฐาน ไม่รีบขยาย scope ก่อนแกนหลักเสถียร")

    add_heading(doc, "7. แผนเริ่มงานครั้งถัดไป", 1)
    add_numbered(doc, "เปิดตัว Electron installer และทดสอบ flow ครอบครัวด้วยข้อมูลจำลองหนึ่งชุด")
    add_numbered(doc, "บันทึกผลจาก acceptance checklist โดยเฉพาะวันเลื่อน, active/inactive, ยอดรายคน และสิทธิ์")
    add_numbered(doc, "แก้เฉพาะ defect ที่พบจากการทดสอบจริงก่อนเพิ่ม feature ใหม่")
    add_numbered(doc, "เพิ่มหน้าทดลองคำสั่งไทยและเก็บตัวอย่างคำสั่งแบบสั้น/ห้วนที่ใช้จริง")
    add_numbered(doc, "เมื่อข้อมูลการใช้งานนิ่งแล้ว จึงตัดสินใจเรื่อง persistence ของ profile, LINE adapter และ Supabase ตามลำดับ")

    add_heading(doc, "8. เกณฑ์พร้อมปิดรอบ Active Event รุ่นแรก", 1)
    for item in [
        "วันที่ที่เลือกในปฏิทินไม่เปลี่ยนเป็นวันนี้ใน modal",
        "เลือกวันไม่ต่อเนื่องแล้วเห็น Inactive ภายในกรอบ Start/End",
        "สร้างและเลือก Custom Category ซ้ำได้",
        "สร้าง Event + Goal + Finance ในรายการเดียวได้",
        "บันทึกยอดแยก ผม/แฟน และคำนวณยอดรวม/เปอร์เซ็นต์ถูกต้อง",
        "กรองเฉพาะผู้ใช้งานแล้ว Challenge card และ dashboard คำนวณใหม่ทันที",
        "ผู้สร้างแก้ไข/ลบได้ ผู้เข้าร่วมบันทึกของตนเองได้ แต่แก้โครงสร้างไม่ได้",
        "Challenge Yes/No สรุปจำนวนวันที่สำเร็จได้",
        "build และ installer ผ่าน พร้อมทดสอบ browser fallback ได้",
    ]:
        add_bullet(doc, item)

    add_body(doc, "หมายเหตุการตัดสินใจ: หากระหว่างทำพบจุดที่กระทบโครงสร้างใหญ่หรือยังต้องเลือกแนวทาง เช่น schema กลาง, cloud sync หรือ identity model ให้เลื่อนไปท้ายแผนก่อน และทำงานที่เป็น UI/behavior/test ซึ่งไม่ผูกกับการตัดสินใจนั้นต่อได้")

    doc.save(OUT)
    print(OUT)


if __name__ == "__main__":
    build()
